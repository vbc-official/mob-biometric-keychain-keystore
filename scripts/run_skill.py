#!/usr/bin/env python3
"""Python runner and input validator for mob-biometric-keychain-keystore."""

import argparse
import json
import sys
from pathlib import Path
from typing import Any, Dict, List

SKILL_SPEC: Dict[str, Any] = json.loads(r"""{
  "id": "084",
  "slug": "mob-biometric-keychain-keystore",
  "title": "Securing Tokens with Biometrics, iOS Keychain, and Android Keystore",
  "description": "Protects authentication tokens, encryption keys, and sensitive user data using hardware-backed iOS Keychain, Android Keystore, and biometric authentication.",
  "category": "Mobile, Desktop & Extensions",
  "language": "en",
  "nd30Compliant": false,
  "inputsRequired": [
    {
      "field": "Secret Types",
      "detail": "Access/refresh tokens, PIN hashes, or SQLCipher DB master keys."
    },
    {
      "field": "Biometric Policy",
      "detail": "Biometric-only vs device passcode fallback, and invalidation on new enrollment."
    },
    {
      "field": "Accessibility Level",
      "detail": "WhenUnlockedThisDeviceOnly vs AfterFirstUnlockThisDeviceOnly for background sync."
    },
    {
      "field": "Platform Targets",
      "detail": "iOS Keychain Services / LocalAuthentication and Android BiometricPrompt / Keystore."
    }
  ],
  "workflowSteps": [
    {
      "stepTitle": "Classify Secrets and Access Control",
      "actions": [
        "Separate background-accessible tokens (AfterFirstUnlockThisDeviceOnly) from foreground secrets (WhenUnlockedThisDeviceOnly).",
        "Disallow iCloud/Google Auto Backup for sensitive auth key material."
      ]
    },
    {
      "stepTitle": "Implement iOS Keychain with SecAccessControl",
      "actions": [
        "Create Keychain items with kSecAttrAccessibleWhenUnlockedThisDeviceOnly and SecAccessControlCreateWithFlags (.biometryCurrentSet).",
        "Use LAContext for user-presence prompts and handle errSecUserCancel and errSecAuthFailed."
      ]
    },
    {
      "stepTitle": "Implement Android Keystore with BiometricPrompt",
      "actions": [
        "Generate AES-256-GCM keys in AndroidKeyStore with setUserAuthenticationRequired(true) and StrongBox fallback.",
        "Pass a BiometricPrompt.CryptoObject(cipher) so OS biometric success unlocks the actual decryption key."
      ]
    },
    {
      "stepTitle": "Handle Enrollment Changes and Key Invalidation",
      "actions": [
        "Catch KeyPermanentlyInvalidatedException (Android) and errSecItemNotFound (iOS) when biometrics change.",
        "Clear stale tokens and require full password/OAuth re-authentication on invalidation."
      ]
    },
    {
      "stepTitle": "Audit Storage and Cleardown on Logout",
      "actions": [
        "Verify via device file inspection that no tokens remain in plist, XML prefs, or logs.",
        "Ensure logout deletes Keychain/Keystore entries and revokes server refresh tokens."
      ]
    }
  ],
  "rules": [
    "Always use *ThisDeviceOnly Keychain accessibility attributes for device-bound session secrets.",
    "Use BIOMETRIC_STRONG (Class 3) on Android whenever gating a CryptoObject.",
    "Never treat a boolean success callback from a biometric prompt as proof of security without CryptoObject/Keychain ACL binding."
  ],
  "pitfalls": [
    "Storing JWTs in AsyncStorage or SharedPreferences because it is convenient.",
    "Leaving Keychain items intact after app uninstall on iOS without handling stale-session detection.",
    "Crashing on devices without enrolled biometrics or hardware StrongBox support."
  ],
  "checklist": [
    "Hardware-backed Keychain and Android Keystore storage wrapper.",
    "Crypto-bound biometric prompt flow with enrollment-change invalidation handling.",
    "Backup exclusion rules (allowBackup/fullBackupContent and ThisDeviceOnly flags).",
    "Verified storage audit confirming zero plaintext secrets on disk."
  ]
}""")


def build_template() -> Dict[str, str]:
    """Create starter JSON keyed by every required field."""
    return {item["field"]: "" for item in SKILL_SPEC["inputsRequired"]}


def validate_payload(payload: Dict[str, Any]) -> Dict[str, Any]:
    """Validate input JSON against required fields."""
    missing: List[str] = []
    present: List[str] = []
    for item in SKILL_SPEC["inputsRequired"]:
        field = item["field"]
        val = payload.get(field)
        if val is None or (isinstance(val, str) and not val.strip()):
            missing.append(field)
        else:
            present.append(field)
    total = len(SKILL_SPEC["inputsRequired"])
    score = round((len(present) / total) * 100, 1) if total else 100.0
    return {
        "skill": SKILL_SPEC["slug"],
        "ready": len(missing) == 0,
        "readinessPercent": score,
        "presentFields": present,
        "missingFields": missing,
    }


def render_runbook(payload: Dict[str, Any]) -> str:
    """Render structured Markdown runbook from supplied inputs."""
    lines = [
        f"# Runbook: [{SKILL_SPEC['id']}] {SKILL_SPEC['title']}",
        f"- Category: {SKILL_SPEC['category']}",
        "",
        "## Provided Inputs",
    ]
    for item in SKILL_SPEC["inputsRequired"]:
        field = item["field"]
        lines.append(f"- **{field}**: {payload.get(field, '<missing>')}")
    lines.append("")
    lines.append("## Workflow Steps")
    for idx, step in enumerate(SKILL_SPEC["workflowSteps"], start=1):
        lines.append(f"{idx}. **{step['stepTitle']}**")
        for act in step["actions"]:
            lines.append(f"   - {act}")
    lines.append("")
    lines.append("## Checklist")
    for chk in SKILL_SPEC["checklist"]:
        lines.append(f"- [ ] {chk}")
    return "\n".join(lines)


def main() -> int:
    parser = argparse.ArgumentParser(description=f"Runner for {SKILL_SPEC['slug']}")
    parser.add_argument("--info", action="store_true")
    parser.add_argument("--checklist", action="store_true")
    parser.add_argument("--template", metavar="FILE")
    parser.add_argument("--validate", metavar="FILE")
    parser.add_argument("--runbook", metavar="FILE")
    args = parser.parse_args()

    if args.template:
        out_path = Path(args.template)
        out_path.write_text(json.dumps(build_template(), indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
        print(f"Wrote starter input template to {out_path}")
        return 0
    if args.validate:
        data = json.loads(Path(args.validate).read_text(encoding="utf-8"))
        report = validate_payload(data)
        print(json.dumps(report, indent=2, ensure_ascii=False))
        return 0 if report["ready"] else 2
    if args.runbook:
        data = json.loads(Path(args.runbook).read_text(encoding="utf-8"))
        print(render_runbook(data))
        return 0
    if args.checklist:
        for idx, chk in enumerate(SKILL_SPEC["checklist"], start=1):
            print(f"{idx}. [ ] {chk}")
        return 0

    print(json.dumps({
        "id": SKILL_SPEC["id"],
        "slug": SKILL_SPEC["slug"],
        "title": SKILL_SPEC["title"],
        "category": SKILL_SPEC["category"],
        "requiredInputCount": len(SKILL_SPEC["inputsRequired"]),
        "workflowStepCount": len(SKILL_SPEC["workflowSteps"]),
    }, indent=2, ensure_ascii=False))
    return 0


if __name__ == "__main__":
    sys.exit(main())
