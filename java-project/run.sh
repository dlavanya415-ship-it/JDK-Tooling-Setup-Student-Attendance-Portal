#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$ROOT_DIR"

if ! command -v java >/dev/null 2>&1; then
  echo "Error: java (JDK 21) is not installed or not on PATH." >&2
  exit 1
fi

if ! command -v mvn >/dev/null 2>&1; then
  echo "Error: mvn (Apache Maven 3.9+) is not installed or not on PATH." >&2
  exit 1
fi

JAVA_MAJOR="$(java -version 2>&1 | awk -F '"' '/version/ {print $2}' | cut -d. -f1)"
if [[ "$JAVA_MAJOR" != "21" ]]; then
  echo "Error: JDK 21 is required (detected major version: ${JAVA_MAJOR:-unknown})." >&2
  exit 1
fi

echo "[1/3] Running JUnit 5 test suite..."
mvn --batch-mode --no-transfer-progress clean test

echo "[2/3] Packaging executable JAR..."
mvn --batch-mode --no-transfer-progress package -DskipTests

JAR_PATH="target/student-attendance-portal-1.0.0.jar"
if [[ ! -f "$JAR_PATH" ]]; then
  echo "Error: Expected artifact not found at $JAR_PATH" >&2
  exit 1
fi

echo "[3/3] Running Student Attendance Portal..."
echo
if [[ $# -eq 0 ]]; then
  exec java -jar "$JAR_PATH" --config config/attendance.properties --query CS --page 1 --page-size 25
else
  exec java -jar "$JAR_PATH" "$@"
fi
