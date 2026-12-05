"""Encryption of the tokens of the networks with Fernet (AES-128-CBC and HMAC-SHA256), with a key
kept out of the database."""

from cryptography.fernet import Fernet, InvalidToken


def draw_token_key() -> str:
    """Return a new random key, as `TOKEN_ENCRYPTION_KEY` takes it."""
    return Fernet.generate_key().decode("ascii")


class FernetTokenCipher:
    """Encrypts and decrypts the tokens of the networks with one key.

    Fernet authenticates what it encrypts: a value altered in the database, or encrypted with
    another key, is refused rather than read wrong.
    """

    def __init__(self, key: str) -> None:
        """Take a key of `draw_token_key`.

        Raises:
            ValueError: When the key is not 32 bytes in base64url.
        """
        self._fernet = Fernet(key.encode("ascii"))

    def encrypt(self, value: str) -> bytes:
        """Return a value encrypted."""
        return self._fernet.encrypt(value.encode())

    def decrypt(self, value: bytes) -> str:
        """Return a value that `encrypt` encrypted.

        Raises:
            ValueError: When the value was not encrypted with this key, or was altered.
        """
        try:
            return self._fernet.decrypt(value).decode()
        except InvalidToken as error:
            raise ValueError("The token was not encrypted with this key.") from error
