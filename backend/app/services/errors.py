"""Expected operation failures; HTTP mapping belongs to the API layer."""

class EmailAlreadyRegisteredError(Exception):
    pass

class InvalidCredentialsError(Exception):
    pass

class InvalidSessionError(Exception):
    pass

class BoardNotCompletedError(Exception):
    pass
