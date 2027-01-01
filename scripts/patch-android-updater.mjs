import fs from 'fs';
import path from 'path';

const pkgPath = path.join('android', 'app', 'src', 'main', 'java', 'com', 'gujarat', 'dailylessonplanner');
fs.mkdirSync(pkgPath, { recursive: true });

// 1. Copy AppUpdaterPlugin.java
fs.copyFileSync(
  path.join('scripts', 'android-updater', 'AppUpdaterPlugin.java'),
  path.join(pkgPath, 'AppUpdaterPlugin.java')
);
console.log('Copied AppUpdaterPlugin.java');

// 2. Copy file_paths.xml for FileProvider
const xmlDir = path.join('android', 'app', 'src', 'main', 'res', 'xml');
fs.mkdirSync(xmlDir, { recursive: true });
fs.copyFileSync(
  path.join('scripts', 'android-updater', 'file_paths.xml'),
  path.join(xmlDir, 'file_paths.xml')
);
console.log('Updated res/xml/file_paths.xml');

// 3. Patch AndroidManifest.xml with REQUEST_INSTALL_PACKAGES and auth deep-link intent filter
const manifestPath = path.join('android', 'app', 'src', 'main', 'AndroidManifest.xml');
if (fs.existsSync(manifestPath)) {
  let manifest = fs.readFileSync(manifestPath, 'utf8');
  if (!manifest.includes('android.permission.REQUEST_INSTALL_PACKAGES')) {
    manifest = manifest.replace(
      '</manifest>',
      '    <uses-permission android:name="android.permission.REQUEST_INSTALL_PACKAGES" />\n</manifest>'
    );
    console.log('Added REQUEST_INSTALL_PACKAGES to AndroidManifest.xml');
  }
  if (!manifest.includes('android:scheme="dailylessonplanner"')) {
    const intentFilter = `
            <intent-filter>
                <action android:name="android.intent.action.VIEW" />
                <category android:name="android.intent.category.DEFAULT" />
                <category android:name="android.intent.category.BROWSABLE" />
                <data android:scheme="dailylessonplanner" android:host="auth" />
            </intent-filter>
        </activity>`;
    manifest = manifest.replace('</activity>', intentFilter);
    console.log('Added dailylessonplanner://auth deep-link intent filter');
  }
  fs.writeFileSync(manifestPath, manifest);
}

// 4. Patch MainActivity.java to register AppUpdaterPlugin
const mainActivityPath = path.join(pkgPath, 'MainActivity.java');
if (fs.existsSync(mainActivityPath)) {
  let mainJava = fs.readFileSync(mainActivityPath, 'utf8');
  if (!mainJava.includes('registerPlugin(AppUpdaterPlugin.class)')) {
    if (!mainJava.includes('import android.os.Bundle;')) {
      mainJava = mainJava.replace(
        'import com.getcapacitor.BridgeActivity;',
        'import android.os.Bundle;\nimport com.getcapacitor.BridgeActivity;'
      );
    }
    if (mainJava.includes('public void onCreate(Bundle savedInstanceState)')) {
      mainJava = mainJava.replace(
        /super\.onCreate\(savedInstanceState\);/,
        'registerPlugin(AppUpdaterPlugin.class);\n        super.onCreate(savedInstanceState);'
      );
    } else {
      mainJava = mainJava.replace(
        /public class MainActivity extends BridgeActivity\s*\{/,
        `public class MainActivity extends BridgeActivity {\n    @Override\n    public void onCreate(Bundle savedInstanceState) {\n        registerPlugin(AppUpdaterPlugin.class);\n        super.onCreate(savedInstanceState);\n    }`
      );
    }
    fs.writeFileSync(mainActivityPath, mainJava);
    console.log('Registered AppUpdaterPlugin in MainActivity.java');
  }
}

// 5. Patch android/app/build.gradle versionCode & versionName
const gradlePath = path.join('android', 'app', 'build.gradle');
const verCode = process.env.VER_CODE || '1';
const verName = process.env.VER_NAME || '1.0.0';
if (fs.existsSync(gradlePath)) {
  let content = fs.readFileSync(gradlePath, 'utf8');
  content = content.replace(/versionCode\s+\d+/, `versionCode ${verCode}`);
  content = content.replace(/versionName\s+"[^"]+"/, `versionName "${verName}"`);
  if (!content.includes('com.google.android.gms:play-services-auth')) {
    if (/dependencies\s*\{/.test(content)) {
      content = content.replace(
        /dependencies\s*\{/,
        "dependencies {\n    implementation 'com.google.android.gms:play-services-auth:21.2.0'"
      );
      console.log('Added play-services-auth:21.2.0 to android/app/build.gradle');
    } else {
      console.warn('WARNING: dependencies block not found in android/app/build.gradle');
    }
  }
  fs.writeFileSync(gradlePath, content);
  console.log(`Updated build.gradle to versionName=${verName}, versionCode=${verCode}`);
}
