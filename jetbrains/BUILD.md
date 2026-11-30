# Building the JetBrains Plugin

Requires **Java 21** (uses Gradle 9.0.0 via `gradlew.bat`; Gradle downloads a JDK 21 if none is installed):

```powershell
.\gradlew.bat buildPlugin
```

The distributable plugin archive is generated at `build/distributions/kollyx-jetbrains-<version>.zip`.

Install it via **Settings → Plugins → ⚙️ → Install Plugin from Disk...**, or upload it to the JetBrains Marketplace.

## Marketplace page

The Marketplace page is built from [`description.html`](description.html), not from `README.md`.
Keep both files in sync.

## TextMate grammar

The plugin registers the grammar in `kollyx.tmbundle/Syntaxes` automatically, so no manual
TextMate setup is needed.
