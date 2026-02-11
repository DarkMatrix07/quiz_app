import json
import base64
import getpass
from tkinter import Tk, filedialog
from cryptography.hazmat.primitives.kdf.pbkdf2 import PBKDF2HMAC
from cryptography.hazmat.primitives import hashes
from cryptography.hazmat.primitives.ciphers.aead import AESGCM

# ---------- File picker ----------
Tk().withdraw()
quiz_path = filedialog.askopenfilename(
    title="Select .quiz file",
    filetypes=[("Quiz files", "*.quiz")]
)

if not quiz_path:
    print("❌ No file selected")
    exit()

password = getpass.getpass("Enter quiz password: ").encode()

# ---------- Load quiz ----------
with open(quiz_path, "r", encoding="utf-8") as f:
    wrapper = json.load(f)

if "encrypted" not in wrapper:
    print("❌ Invalid quiz file")
    exit()

encrypted_b64 = wrapper["encrypted"]

# ---------- Decode ----------
combined = base64.b64decode(encrypted_b64)

salt = combined[:16]
iv = combined[16:28]
ciphertext = combined[28:]

# ---------- Key derivation ----------
kdf = PBKDF2HMAC(
    algorithm=hashes.SHA256(),
    length=32,
    salt=salt,
    iterations=100000,
)

key = kdf.derive(password)

# ---------- Decrypt ----------
try:
    aesgcm = AESGCM(key)
    decrypted = aesgcm.decrypt(iv, ciphertext, None)
    quiz_data = json.loads(decrypted.decode("utf-8"))
except Exception as e:
    print("❌ Decryption failed (wrong password or corrupted file)")
    exit()

# ---------- Save output ----------
out_path = quiz_path.replace(".quiz", "_DECOMPILED.json")
with open(out_path, "w", encoding="utf-8") as f:
    json.dump(quiz_data, f, indent=2)

print("✅ Decryption successful!")
print(f"📄 Output saved as: {out_path}")
