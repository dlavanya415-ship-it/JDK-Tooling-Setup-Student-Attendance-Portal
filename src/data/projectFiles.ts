import JSZip from 'jszip';

import pomXml from '../../java-project/pom.xml?raw';
import gitignore from '../../java-project/.gitignore?raw';
import editorconfig from '../../java-project/.editorconfig?raw';
import readmeMd from '../../java-project/README.md?raw';
import runSh from '../../java-project/run.sh?raw';
import ciYml from '../../java-project/.github/workflows/ci.yml?raw';
import ideaRunXml from '../../java-project/.idea/runConfigurations/AttendancePortalApp.xml?raw';
import externalProps from '../../java-project/config/attendance.properties?raw';
import classpathProps from '../../java-project/src/main/resources/application.properties?raw';

import attendanceConfigJava from '../../java-project/src/main/java/edu/portal/attendance/AttendanceConfig.java?raw';
import attendancePortalAppJava from '../../java-project/src/main/java/edu/portal/attendance/AttendancePortalApp.java?raw';
import attendanceProcessorJava from '../../java-project/src/main/java/edu/portal/attendance/AttendanceProcessor.java?raw';
import attendanceRecordJava from '../../java-project/src/main/java/edu/portal/attendance/AttendanceRecord.java?raw';
import attendanceStatusJava from '../../java-project/src/main/java/edu/portal/attendance/AttendanceStatus.java?raw';
import attendanceSummaryJava from '../../java-project/src/main/java/edu/portal/attendance/AttendanceSummary.java?raw';
import configurationExceptionJava from '../../java-project/src/main/java/edu/portal/attendance/ConfigurationException.java?raw';
import inputValidatorJava from '../../java-project/src/main/java/edu/portal/attendance/InputValidator.java?raw';
import pageResultJava from '../../java-project/src/main/java/edu/portal/attendance/PageResult.java?raw';
import validationExceptionJava from '../../java-project/src/main/java/edu/portal/attendance/ValidationException.java?raw';
import attendanceProcessorTestJava from '../../java-project/src/test/java/edu/portal/attendance/AttendanceProcessorTest.java?raw';

export type FileLanguage = 'java' | 'xml' | 'properties' | 'yaml' | 'bash' | 'markdown' | 'plain';

export interface ProjectFile {
  path: string;
  name: string;
  group: 'Source' | 'Tests' | 'Configuration' | 'Tooling & CI' | 'Documentation';
  language: FileLanguage;
  summary: string;
  content: string;
  executable?: boolean;
}

export const PROJECT_FILES: ProjectFile[] = [
  {
    path: 'src/main/java/edu/portal/attendance/AttendancePortalApp.java',
    name: 'AttendancePortalApp.java',
    group: 'Source',
    language: 'java',
    summary: 'Main CLI entry point measuring System.nanoTime() timings with clean error boundaries.',
    content: attendancePortalAppJava,
  },
  {
    path: 'src/main/java/edu/portal/attendance/AttendanceProcessor.java',
    name: 'AttendanceProcessor.java',
    group: 'Source',
    language: 'java',
    summary: 'Deterministic 45,000-record seeder, zero-allocation filter, O(n) summary, and pagination.',
    content: attendanceProcessorJava,
  },
  {
    path: 'src/main/java/edu/portal/attendance/AttendanceConfig.java',
    name: 'AttendanceConfig.java',
    group: 'Source',
    language: 'java',
    summary: 'Loads classpath + external properties with symlink, size, and numeric range checks.',
    content: attendanceConfigJava,
  },
  {
    path: 'src/main/java/edu/portal/attendance/InputValidator.java',
    name: 'InputValidator.java',
    group: 'Source',
    language: 'java',
    summary: 'Control-character stripping, query length enforcement, and page/pageSize clamping.',
    content: inputValidatorJava,
  },
  {
    path: 'src/main/java/edu/portal/attendance/AttendanceRecord.java',
    name: 'AttendanceRecord.java',
    group: 'Source',
    language: 'java',
    summary: 'Immutable Java 21 record with compact invariant validation.',
    content: attendanceRecordJava,
  },
  {
    path: 'src/main/java/edu/portal/attendance/AttendanceStatus.java',
    name: 'AttendanceStatus.java',
    group: 'Source',
    language: 'java',
    summary: 'Discrete attendance outcomes (PRESENT, LATE, EXCUSED, ABSENT).',
    content: attendanceStatusJava,
  },
  {
    path: 'src/main/java/edu/portal/attendance/AttendanceSummary.java',
    name: 'AttendanceSummary.java',
    group: 'Source',
    language: 'java',
    summary: 'Aggregated attendance metrics overall and per department.',
    content: attendanceSummaryJava,
  },
  {
    path: 'src/main/java/edu/portal/attendance/PageResult.java',
    name: 'PageResult.java',
    group: 'Source',
    language: 'java',
    summary: 'Immutable paginated response recording requested vs. clamped bounds.',
    content: pageResultJava,
  },
  {
    path: 'src/main/java/edu/portal/attendance/ConfigurationException.java',
    name: 'ConfigurationException.java',
    group: 'Source',
    language: 'java',
    summary: 'User-safe unchecked exception for malformed or missing configuration.',
    content: configurationExceptionJava,
  },
  {
    path: 'src/main/java/edu/portal/attendance/ValidationException.java',
    name: 'ValidationException.java',
    group: 'Source',
    language: 'java',
    summary: 'User-safe unchecked exception for invalid queries, departments, or CLI flags.',
    content: validationExceptionJava,
  },
  {
    path: 'src/test/java/edu/portal/attendance/AttendanceProcessorTest.java',
    name: 'AttendanceProcessorTest.java',
    group: 'Tests',
    language: 'java',
    summary: 'JUnit 5 suite covering edge cases, malformed config, timing budgets, and CLI hygiene.',
    content: attendanceProcessorTestJava,
  },
  {
    path: 'config/attendance.properties',
    name: 'attendance.properties',
    group: 'Configuration',
    language: 'properties',
    summary: 'External runtime overrides loaded without rebuilding the JAR.',
    content: externalProps,
  },
  {
    path: 'src/main/resources/application.properties',
    name: 'application.properties',
    group: 'Configuration',
    language: 'properties',
    summary: 'Classpath baseline defaults embedded inside the packaged JAR.',
    content: classpathProps,
  },
  {
    path: 'pom.xml',
    name: 'pom.xml',
    group: 'Tooling & CI',
    language: 'xml',
    summary: 'Pinned Java 21 Maven build with Enforcer, Compiler (-Werror), Surefire, Jar, and Exec plugins.',
    content: pomXml,
  },
  {
    path: '.github/workflows/ci.yml',
    name: 'ci.yml',
    group: 'Tooling & CI',
    language: 'yaml',
    summary: 'GitHub Actions on: push workflow with Temurin JDK 21 and Maven cache.',
    content: ciYml,
  },
  {
    path: 'run.sh',
    name: 'run.sh',
    group: 'Tooling & CI',
    language: 'bash',
    summary: 'One-command JDK 21 check, JUnit 5 test, JAR package, and CLI execution script.',
    content: runSh,
    executable: true,
  },
  {
    path: '.idea/runConfigurations/AttendancePortalApp.xml',
    name: 'AttendancePortalApp.xml',
    group: 'Tooling & CI',
    language: 'xml',
    summary: 'Shared IntelliJ IDEA run configuration tracked cleanly in Git.',
    content: ideaRunXml,
  },
  {
    path: '.gitignore',
    name: '.gitignore',
    group: 'Tooling & CI',
    language: 'plain',
    summary: 'Excludes Maven target/, local IDEA state, crash logs, and secret files.',
    content: gitignore,
  },
  {
    path: '.editorconfig',
    name: '.editorconfig',
    group: 'Tooling & CI',
    language: 'plain',
    summary: 'Consistent UTF-8, LF endings, and indentation across editors.',
    content: editorconfig,
  },
  {
    path: 'README.md',
    name: 'README.md',
    group: 'Documentation',
    language: 'markdown',
    summary: 'Setup guide, Git hygiene, config reference, security check, and trade-offs report.',
    content: readmeMd,
  },
];

export const FILE_GROUPS: ProjectFile['group'][] = [
  'Source',
  'Tests',
  'Configuration',
  'Tooling & CI',
  'Documentation',
];

export async function downloadProjectZip(): Promise<void> {
  const zip = new JSZip();
  const root = zip.folder('student-attendance-portal');
  if (!root) {
    throw new Error('Could not initialize archive.');
  }

  for (const file of PROJECT_FILES) {
    root.file(file.path, file.content, {
      unixPermissions: file.executable ? '755' : '644',
    });
  }

  const blob = await zip.generateAsync({
    type: 'blob',
    platform: 'UNIX',
    compression: 'DEFLATE',
    compressionOptions: { level: 6 },
  });

  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = 'student-attendance-portal-java21.zip';
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
