plugins {
    id("java")
    id("org.jetbrains.intellij.platform") version "2.20.1"
}

group = providers.gradleProperty("pluginGroup").get()
version = providers.gradleProperty("pluginVersion").get()

java {
    sourceCompatibility = JavaVersion.VERSION_21
    targetCompatibility = JavaVersion.VERSION_21
}

repositories {
    mavenCentral()
    intellijPlatform {
        defaultRepositories()
    }
}

dependencies {
    intellijPlatform {
        create(
            providers.gradleProperty("platformType").get(),
            providers.gradleProperty("platformVersion").get()
        )
        bundledPlugin("org.jetbrains.plugins.textmate")
    }
}

tasks.named<ProcessResources>("processResources") {
    duplicatesStrategy = DuplicatesStrategy.EXCLUDE
    from("Kollyx.xml") {
        into("fileTypes")
    }
    from("icons") {
        include("*.svg")
        into("icons")
    }
}

// TextMate reads bundles from disk, so ship it next to lib/ in the plugin directory.
// The grammar has a single source: the one in kollyx.tmbundle.
tasks.named<org.jetbrains.intellij.platform.gradle.tasks.PrepareSandboxTask>("prepareSandbox") {
    from("textmate") {
        into("${rootProject.name}/textmate")
    }
    from("kollyx.tmbundle/Syntaxes") {
        into("${rootProject.name}/textmate/syntaxes")
    }
}

intellijPlatform {
    pluginConfiguration {
        id = "dev.kollyx.yedawa"
        name = providers.gradleProperty("pluginName")
        version = providers.gradleProperty("pluginVersion")
        description = providers.fileContents(layout.projectDirectory.file("description.html")).asText
        changeNotes = """
            <ul>
              <li>Initial release: <code>.klx</code> FileType, TextMate bundle with embedded LaTeX highlighting, <code>import "pkg:..."</code>, theorem labels/statuses, <code>@formal</code> / <code>@verify</code> CAS, and <code>!blake3</code> modifier.</li>
            </ul>
        """.trimIndent()
        vendor {
            name = "Kollyx"
            url = "https://github.com/kollyx/kollyx"
        }
        ideaVersion {
            sinceBuild = "243"
            untilBuild = provider { null }
        }
    }
}
