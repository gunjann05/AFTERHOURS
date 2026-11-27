"""Role-based access control: the dependencies themselves and the admin API."""

import pytest
from fastapi import Depends, FastAPI
from fastapi.testclient import TestClient

from app.api.deps import get_current_user, require_admin, require_customer, require_roles
from app.core.exceptions import register_exception_handlers
from app.db.session import get_db
from app.models.user import User, UserRole

ADMIN_USERS = "/api/v1/admin/users"


# ---------- the dependencies, on a tiny throwaway app ----------

@pytest.fixture
def rbac_client(session_factory):
    mini = FastAPI()
    register_exception_handlers(mini)

    @mini.get("/any-user")
    def any_user(user: User = Depends(get_current_user)):
        return {"role": user.role.value}

    @mini.get("/admin-only")
    def admin_only(user: User = Depends(require_admin)):
        return {"ok": True}

    @mini.get("/customer-only")
    def customer_only(user: User = Depends(require_customer)):
        return {"ok": True}

    @mini.get("/either")
    def either(user: User = Depends(require_roles(UserRole.ADMIN, UserRole.CUSTOMER))):
        return {"ok": True}

    def override_get_db():
        db = session_factory()
        try:
            yield db
        finally:
            db.close()

    mini.dependency_overrides[get_db] = override_get_db
    return TestClient(mini)


# login still goes through the real app's client (same database)
@pytest.fixture
def mini_headers(client, auth_headers):
    return auth_headers


@pytest.mark.parametrize("path", ["/any-user", "/admin-only", "/customer-only", "/either"])
def test_protected_routes_reject_anonymous_requests(rbac_client, path):
    response = rbac_client.get(path)
    assert response.status_code == 401
    assert response.json()["error"]["code"] == "not_authenticated"


def test_admin_only_route(rbac_client, make_user, mini_headers):
    admin = make_user("admin@example.com", role=UserRole.ADMIN)
    customer = make_user("cust@example.com")
    assert rbac_client.get("/admin-only", headers=mini_headers(admin)).status_code == 200

    denied = rbac_client.get("/admin-only", headers=mini_headers(customer))
    assert denied.status_code == 403
    assert denied.json()["error"]["code"] == "insufficient_permissions"


def test_customer_only_route(rbac_client, make_user, mini_headers):
    admin = make_user("admin@example.com", role=UserRole.ADMIN)
    customer = make_user("cust@example.com")
    assert rbac_client.get("/customer-only", headers=mini_headers(customer)).status_code == 200
    assert rbac_client.get("/customer-only", headers=mini_headers(admin)).status_code == 403


def test_multi_role_route_allows_both(rbac_client, make_user, mini_headers):
    admin = make_user("admin@example.com", role=UserRole.ADMIN)
    customer = make_user("cust@example.com")
    assert rbac_client.get("/either", headers=mini_headers(admin)).status_code == 200
    assert rbac_client.get("/either", headers=mini_headers(customer)).status_code == 200


def test_role_change_takes_effect_on_existing_token(rbac_client, make_user, mini_headers, session_factory):
    customer = make_user("cust@example.com")
    headers = mini_headers(customer)
    assert rbac_client.get("/admin-only", headers=headers).status_code == 403

    with session_factory() as db:
        db.get(User, customer.id).role = UserRole.ADMIN
        db.commit()
    # Same token, new role: the role is read from the DB, not stored in the JWT.
    assert rbac_client.get("/admin-only", headers=headers).status_code == 200


# ---------- admin user-management API ----------

def test_admin_list_requires_authentication(client):
    assert client.get(ADMIN_USERS).status_code == 401


def test_admin_list_forbidden_for_customers(client, make_user, auth_headers):
    customer = make_user("cust@example.com")
    response = client.get(ADMIN_USERS, headers=auth_headers(customer))
    assert response.status_code == 403
    assert response.json()["error"]["code"] == "insufficient_permissions"


def test_admin_can_list_users_without_hashes(client, make_user, auth_headers):
    admin = make_user("admin@example.com", role=UserRole.ADMIN)
    make_user("a@example.com")
    make_user("b@example.com")
    response = client.get(ADMIN_USERS, headers=auth_headers(admin))
    assert response.status_code == 200
    body = response.json()
    assert body["total"] == 3
    assert [u["email"] for u in body["items"]] == ["admin@example.com", "a@example.com", "b@example.com"]
    assert "argon2" not in response.text.lower()
    assert "hashed_password" not in response.text


def test_admin_list_pagination(client, make_user, auth_headers):
    admin = make_user("admin@example.com", role=UserRole.ADMIN)
    for i in range(4):
        make_user(f"user{i}@example.com")
    headers = auth_headers(admin)

    page = client.get(ADMIN_USERS, params={"limit": 2, "offset": 1}, headers=headers).json()
    assert page["total"] == 5
    assert page["limit"] == 2 and page["offset"] == 1
    assert [u["email"] for u in page["items"]] == ["user0@example.com", "user1@example.com"]


@pytest.mark.parametrize("params", [{"limit": 0}, {"limit": 101}, {"offset": -1}])
def test_admin_list_rejects_bad_pagination(client, make_user, auth_headers, params):
    admin = make_user("admin@example.com", role=UserRole.ADMIN)
    response = client.get(ADMIN_USERS, params=params, headers=auth_headers(admin))
    assert response.status_code == 422


def test_admin_can_deactivate_user_who_then_cannot_log_in(client, make_user, auth_headers):
    admin = make_user("admin@example.com", role=UserRole.ADMIN)
    customer = make_user("cust@example.com")

    response = client.patch(
        f"{ADMIN_USERS}/{customer.id}", json={"is_active": False}, headers=auth_headers(admin)
    )
    assert response.status_code == 200
    assert response.json()["is_active"] is False

    login = client.post("/api/v1/auth/login", json={"email": customer.email, "password": customer.password})
    assert login.status_code == 403


def test_admin_can_promote_user(client, make_user, auth_headers):
    admin = make_user("admin@example.com", role=UserRole.ADMIN)
    customer = make_user("cust@example.com")
    response = client.patch(
        f"{ADMIN_USERS}/{customer.id}", json={"role": "admin"}, headers=auth_headers(admin)
    )
    assert response.status_code == 200
    assert response.json()["role"] == "admin"
    # The promoted user can now use admin routes.
    assert client.get(ADMIN_USERS, headers=auth_headers(customer)).status_code == 200


def test_customer_cannot_use_admin_patch(client, make_user, auth_headers):
    attacker = make_user("cust@example.com")
    response = client.patch(
        f"{ADMIN_USERS}/{attacker.id}", json={"role": "admin"}, headers=auth_headers(attacker)
    )
    assert response.status_code == 403


def test_admin_cannot_demote_or_deactivate_themselves(client, make_user, auth_headers):
    admin = make_user("admin@example.com", role=UserRole.ADMIN)
    headers = auth_headers(admin)
    for body in ({"role": "customer"}, {"is_active": False}):
        response = client.patch(f"{ADMIN_USERS}/{admin.id}", json=body, headers=headers)
        assert response.status_code == 403
        assert response.json()["error"]["code"] == "cannot_modify_self"


def test_admin_patch_unknown_user_returns_404(client, make_user, auth_headers):
    admin = make_user("admin@example.com", role=UserRole.ADMIN)
    response = client.patch(f"{ADMIN_USERS}/99999", json={"is_active": False}, headers=auth_headers(admin))
    assert response.status_code == 404
    assert response.json()["error"]["code"] == "not_found"


def test_admin_patch_rejects_invalid_role(client, make_user, auth_headers):
    admin = make_user("admin@example.com", role=UserRole.ADMIN)
    customer = make_user("cust@example.com")
    response = client.patch(
        f"{ADMIN_USERS}/{customer.id}", json={"role": "superuser"}, headers=auth_headers(admin)
    )
    assert response.status_code == 422


def test_admin_patch_cannot_change_email_or_password(client, make_user, auth_headers, session_factory):
    admin = make_user("admin@example.com", role=UserRole.ADMIN)
    customer = make_user("cust@example.com")
    response = client.patch(
        f"{ADMIN_USERS}/{customer.id}",
        json={"email": "evil@example.com", "hashed_password": "x", "is_active": True},
        headers=auth_headers(admin),
    )
    assert response.status_code == 200
    with session_factory() as db:
        user = db.get(User, customer.id)
        assert user.email == "cust@example.com"
        assert user.hashed_password.startswith("$argon2")
