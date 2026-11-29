"""Błędy operacji serwisowych, które warstwa API mapuje na odpowiedzi HTTP."""

class EmailAlreadyRegisteredError(Exception):
    pass

class InvalidCredentialsError(Exception):
    pass

class InvalidSessionError(Exception):
    pass

class BoardNotCompletedError(Exception):
    pass
