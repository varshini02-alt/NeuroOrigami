import sys, os
sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))

from app.auth.security import hash_password, verify_password, create_access_token, decode_access_token


def test_password_hash_roundtrip():
    hashed = hash_password("mypassword123")
    assert hashed != "mypassword123"
    assert verify_password("mypassword123", hashed)
    assert not verify_password("wrongpassword", hashed)


def test_jwt_roundtrip():
    token = create_access_token({"sub": "user123", "role": "user"})
    payload = decode_access_token(token)
    assert payload["sub"] == "user123"
    assert payload["role"] == "user"


def test_invalid_token_returns_none():
    assert decode_access_token("not.a.valid.token") is None
