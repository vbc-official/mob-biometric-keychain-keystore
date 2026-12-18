#!/usr/bin/env bash
set -euo pipefail

SKILL_ID="084"
SKILL_SLUG="mob-biometric-keychain-keystore"
REPO_URL="https://github.com/vbc-official/mob-biometric-keychain-keystore.git"
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

show_help() {
  cat <<EOF
Usage: bash scripts/quickstart.sh [--info | --inputs | --checklist | --template FILE | --validate FILE | --install DIR]
Skill: [${SKILL_ID}] ${SKILL_SLUG}
EOF
}

show_info() {
  printf 'Skill ID: %s\n' "${SKILL_ID}"
  printf 'Slug:     %s\n' "${SKILL_SLUG}"
  printf 'Repo:     %s\n' "${REPO_URL}"
}

show_inputs() {
  printf 'Required inputs for %s:\n' "${SKILL_SLUG}"
  printf '  - %s: %s\n' "Secret Types" "Access/refresh tokens, PIN hashes, or SQLCipher DB master keys."
  printf '  - %s: %s\n' "Biometric Policy" "Biometric-only vs device passcode fallback, and invalidation on new enrollment."
  printf '  - %s: %s\n' "Accessibility Level" "WhenUnlockedThisDeviceOnly vs AfterFirstUnlockThisDeviceOnly for background sync."
  printf '  - %s: %s\n' "Platform Targets" "iOS Keychain Services / LocalAuthentication and Android BiometricPrompt / Keystore."
}

show_checklist() {
  printf 'Verification checklist for %s:\n' "${SKILL_SLUG}"
  printf '%s\n' "1. [ ] Hardware-backed Keychain and Android Keystore storage wrapper."
  printf '%s\n' "2. [ ] Crypto-bound biometric prompt flow with enrollment-change invalidation handling."
  printf '%s\n' "3. [ ] Backup exclusion rules (allowBackup/fullBackupContent and ThisDeviceOnly flags)."
  printf '%s\n' "4. [ ] Verified storage audit confirming zero plaintext secrets on disk."
}

MODE="${1:---info}"
case "${MODE}" in
  --help|-h) show_help ;;
  --info) show_info ;;
  --inputs) show_inputs ;;
  --checklist) show_checklist ;;
  --playbook)
    printf 'Workflow Playbook for %s:\n' "${SKILL_SLUG}"
  printf '%s\n' "1. Classify Secrets and Access Control"
  printf '   - %s\n' "Separate background-accessible tokens (AfterFirstUnlockThisDeviceOnly) from foreground secrets (WhenUnlockedThisDeviceOnly)."
  printf '   - %s\n' "Disallow iCloud/Google Auto Backup for sensitive auth key material."
  printf '%s\n' "2. Implement iOS Keychain with SecAccessControl"
  printf '   - %s\n' "Create Keychain items with kSecAttrAccessibleWhenUnlockedThisDeviceOnly and SecAccessControlCreateWithFlags (.biometryCurrentSet)."
  printf '   - %s\n' "Use LAContext for user-presence prompts and handle errSecUserCancel and errSecAuthFailed."
  printf '%s\n' "3. Implement Android Keystore with BiometricPrompt"
  printf '   - %s\n' "Generate AES-256-GCM keys in AndroidKeyStore with setUserAuthenticationRequired(true) and StrongBox fallback."
  printf '   - %s\n' "Pass a BiometricPrompt.CryptoObject(cipher) so OS biometric success unlocks the actual decryption key."
  printf '%s\n' "4. Handle Enrollment Changes and Key Invalidation"
  printf '   - %s\n' "Catch KeyPermanentlyInvalidatedException (Android) and errSecItemNotFound (iOS) when biometrics change."
  printf '   - %s\n' "Clear stale tokens and require full password/OAuth re-authentication on invalidation."
  printf '%s\n' "5. Audit Storage and Cleardown on Logout"
  printf '   - %s\n' "Verify via device file inspection that no tokens remain in plist, XML prefs, or logs."
  printf '   - %s\n' "Ensure logout deletes Keychain/Keystore entries and revokes server refresh tokens."
    printf '\nRules & Guardrails:\n'
  printf '  * %s\n' "Always use *ThisDeviceOnly Keychain accessibility attributes for device-bound session secrets."
  printf '  * %s\n' "Use BIOMETRIC_STRONG (Class 3) on Android whenever gating a CryptoObject."
  printf '  * %s\n' "Never treat a boolean success callback from a biometric prompt as proof of security without CryptoObject/Keychain ACL binding."
    ;;
  --template)
    OUT_FILE="${2:-input-template.json}"
    if command -v python >/dev/null 2>&1; then python "${SCRIPT_DIR}/run_skill.py" --template "${OUT_FILE}"; else node "${SCRIPT_DIR}/validate_skill.js" --template "${OUT_FILE}"; fi
    ;;
  --validate)
    IN_FILE="${2:?Missing input JSON file path}"
    if command -v python >/dev/null 2>&1; then python "${SCRIPT_DIR}/run_skill.py" --validate "${IN_FILE}"; else node "${SCRIPT_DIR}/validate_skill.js" --validate "${IN_FILE}"; fi
    ;;
  --install)
    TARGET_DIR="${2:-.agents/skills/${SKILL_SLUG}}"
    git clone "${REPO_URL}" "${TARGET_DIR}"
    ;;
  *)
    show_help
    exit 1
    ;;
esac
