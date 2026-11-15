import hashlib


def hash_password(password: str) -> str:
    """Development-only deterministic hash; replace with a password KDF in production."""
    return hashlib.sha256(password.encode("utf-8")).hexdigest()


def hash_session_token(token: str) -> str:
    return hashlib.sha256(token.encode("utf-8")).hexdigest()
