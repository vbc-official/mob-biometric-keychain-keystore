# Securing Tokens with Biometrics, iOS Keychain, and Android Keystore (Bảo mật Token bằng Sinh trắc học, iOS Keychain và Android Keystore)

> **Category / Danh mục:** Mobile, Desktop & Extensions | **Repository:** `vbc-official/mob-biometric-keychain-keystore` | **License:** MIT

- **EN:** Protects authentication tokens, encryption keys, and sensitive user data using hardware-backed iOS Keychain, Android Keystore, and biometric authentication.
- **VI:** **Bảo mật Token bằng Sinh trắc học, iOS Keychain và Android Keystore** - Bảo vệ token xác thực, khóa mã hóa và dữ liệu nhạy cảm bằng phần cứng iOS Keychain, Android Keystore và xác thực sinh trắc học.

---

## 1. Overview & Core Capabilities / Tổng quan & Chức năng

This bilingual SEO skill equips AI agents and practitioners with a complete, repeatable execution workflow for **Securing Tokens with Biometrics, iOS Keychain, and Android Keystore** (**Bảo mật Token bằng Sinh trắc học, iOS Keychain và Android Keystore**):
1. **Input Schema Enforcement / Kiểm tra đầu vào:** Validates 4 required input fields before execution begins.
2. **Structured 5-Step Workflow / Quy trình 5 bước chuẩn:** Guides execution from discovery and standards checks through final deliverable generation.
3. **Guardrails & Quality Gate / Kiểm soát chất lượng:** Enforces domain rules, highlights common failure modes, and provides a 4-item verification checklist.

## 2. When to Use & Sample Prompts / Khi nào sử dụng & Câu lệnh mẫu

- Storing OAuth refresh tokens, session keys, or local database encryption keys securely.
- Adding Face ID, Touch ID, or Android BiometricPrompt gating to sensitive actions.
- Auditing mobile apps for insecure plaintext storage in UserDefaults, SharedPreferences, or AsyncStorage.

**Sample Prompts (EN / VI):**
- *"Use `mob-biometric-keychain-keystore` to execute Securing Tokens with Biometrics, iOS Keychain, and Android Keystore for my current project."*
- *"Áp dụng skill `mob-biometric-keychain-keystore` (Bảo mật Token bằng Sinh trắc học, iOS Keychain và Android Keystore) cho dự án hiện tại và xuất checklist nghiệm thu."*
- *"Generate the required input template and verification checklist for Securing Tokens with Biometrics, iOS Keychain, and Android Keystore."*

## 3. Core Principles & Standards / Nguyên tắc & Tiêu chuẩn

- Never store secrets or tokens in UserDefaults, SharedPreferences, AsyncStorage, or unencrypted SQLite.
- Bind biometric unlock to cryptographic Keychain/Keystore keys rather than relying on a boolean UI callback.
- Enforce explicit fallback policies and handle biometric enrollment changes safely.

## 4. Required Inputs / Dữ liệu đầu vào

| Input Field | Requirement & Format |
| :--- | :--- |
| **Secret Types** | Access/refresh tokens, PIN hashes, or SQLCipher DB master keys. |
| **Biometric Policy** | Biometric-only vs device passcode fallback, and invalidation on new enrollment. |
| **Accessibility Level** | WhenUnlockedThisDeviceOnly vs AfterFirstUnlockThisDeviceOnly for background sync. |
| **Platform Targets** | iOS Keychain Services / LocalAuthentication and Android BiometricPrompt / Keystore. |

**Sample JSON Payload (`input.json`):**
```json
{
  "Secret Types": "<Access/refresh tokens, PIN hashes, or SQLCipher >",
  "Biometric Policy": "<Biometric-only vs device passcode fallback, and >",
  "Accessibility Level": "<WhenUnlockedThisDeviceOnly vs AfterFirstUnlockTh>",
  "Platform Targets": "<iOS Keychain Services / LocalAuthentication and >"
}
```

## 5. Step-by-Step Workflow / Quy trình thực hiện từng bước

### Step 1: Classify Secrets and Access Control
  - Separate background-accessible tokens (AfterFirstUnlockThisDeviceOnly) from foreground secrets (WhenUnlockedThisDeviceOnly).
  - Disallow iCloud/Google Auto Backup for sensitive auth key material.

### Step 2: Implement iOS Keychain with SecAccessControl
  - Create Keychain items with kSecAttrAccessibleWhenUnlockedThisDeviceOnly and SecAccessControlCreateWithFlags (.biometryCurrentSet).
  - Use LAContext for user-presence prompts and handle errSecUserCancel and errSecAuthFailed.

### Step 3: Implement Android Keystore with BiometricPrompt
  - Generate AES-256-GCM keys in AndroidKeyStore with setUserAuthenticationRequired(true) and StrongBox fallback.
  - Pass a BiometricPrompt.CryptoObject(cipher) so OS biometric success unlocks the actual decryption key.

### Step 4: Handle Enrollment Changes and Key Invalidation
  - Catch KeyPermanentlyInvalidatedException (Android) and errSecItemNotFound (iOS) when biometrics change.
  - Clear stale tokens and require full password/OAuth re-authentication on invalidation.

### Step 5: Audit Storage and Cleardown on Logout
  - Verify via device file inspection that no tokens remain in plist, XML prefs, or logs.
  - Ensure logout deletes Keychain/Keystore entries and revokes server refresh tokens.

## 6. Rules, Formulas & Guardrails / Quy tắc & Định mức kiểm soát

- Always use *ThisDeviceOnly Keychain accessibility attributes for device-bound session secrets.
- Use BIOMETRIC_STRONG (Class 3) on Android whenever gating a CryptoObject.
- Never treat a boolean success callback from a biometric prompt as proof of security without CryptoObject/Keychain ACL binding.

## 7. Common Pitfalls & Verification Checklist / Lỗi thường gặp & Checklist nghiệm thu

### Common Pitfalls to Avoid
- [!] Storing JWTs in AsyncStorage or SharedPreferences because it is convenient.
- [!] Leaving Keychain items intact after app uninstall on iOS without handling stale-session detection.
- [!] Crashing on devices without enrolled biometrics or hardware StrongBox support.

### Verification Checklist
- [ ] Hardware-backed Keychain and Android Keystore storage wrapper.
- [ ] Crypto-bound biometric prompt flow with enrollment-change invalidation handling.
- [ ] Backup exclusion rules (allowBackup/fullBackupContent and ThisDeviceOnly flags).
- [ ] Verified storage audit confirming zero plaintext secrets on disk.

## 8. Installation & Repository Layout / Hướng dẫn Cài đặt & Cấu trúc Kho

### Quick Install / Cài đặt nhanh
```bash
git clone https://github.com/vbc-official/mob-biometric-keychain-keystore.git
```

- **Antigravity Plugin:** Copy this repository into `%USERPROFILE%\.gemini\config\plugins\mob-biometric-keychain-keystore` (Windows) or `~/.gemini/config/plugins/mob-biometric-keychain-keystore` (macOS/Linux).
- **Standalone Skill (Antigravity / Claude Code / Codex / Cursor / Gemini CLI):** Copy `skills/mob-biometric-keychain-keystore/` into `.agents/skills/mob-biometric-keychain-keystore` or `.claude/skills/mob-biometric-keychain-keystore`.

### Repository Layout / Cấu trúc tệp
```text
mob-biometric-keychain-keystore/
├── SKILL.md                              # Bilingual EN/VI agent instruction specification
├── skills/mob-biometric-keychain-keystore/SKILL.md         # Plugin-compatible skill path
├── plugin.json                           # Antigravity plugin manifest
├── README.md                             # Bilingual EN/VI user & SEO guide
└── assets/icon.svg
```

## License / Giấy phép

MIT License - Copyright (c) 2026 Vietnam Enterprise Community Development Co., Ltd. (VBC).
