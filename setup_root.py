"""Cria ou substitui a credencial local; não guarda a senha em texto puro."""
from getpass import getpass
from pathlib import Path
import hashlib
import secrets


def derive(password, salt):
    return hashlib.scrypt(password.encode(), salt=salt, n=2**15, r=8, p=1, maxmem=64 << 20).hex()


def configure(password):
    if len(password) < 8:
        raise ValueError("Use no mínimo oito caracteres.")
    folder = Path(__file__).resolve().parent / ".secrets"
    folder.mkdir(mode=0o700, exist_ok=True)
    salt = secrets.token_bytes(16)
    temp = folder / secrets.token_hex(12)
    with temp.open("x") as out:
        # O container não-root lê este arquivo montado; o diretório no host é privado.
        out.write(salt.hex() + ":" + derive(password, salt))
    temp.chmod(0o444)
    temp.replace(folder / "root.hash")


if __name__ == "__main__":
    configure(getpass("Nova senha do root: "))
