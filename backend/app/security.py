import hashlib


def hash_password(password: str) -> str:
    """Wylicza skrót hasła na potrzeby prototypu. W produkcji potrzebna jest funkcja KDF do haseł."""
    return hashlib.sha256(password.encode("utf-8")).hexdigest()


def hash_session_token(token: str) -> str:
    return hashlib.sha256(token.encode("utf-8")).hexdigest()
