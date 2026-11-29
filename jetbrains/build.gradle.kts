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
    from("kollyx.tmbundle") {
        into("tmbundle")
    }
}

intellijPlatform {
    pluginConfiguration {
        id = "dev.kollyx.yedawa"
        name = providers.gradleProperty("pluginName")
        version = providers.gradleProperty("pluginVersion")
        description = """
            <p>Official language support for <b>Kollyx (<code>.klx</code>)</b>, a declarative academic build system, static theorem DAG analyzer, compile-time symbolic CAS (<code>@verify</code>), multi-prover formal verification bridge (<code>@formal</code> for <b>Lean 4</b>, <b>Coq/Rocq</b>, and <b>Isabelle/HOL</b>), and native 2D LaTeX-to-PDF/HTML typesetting engine.</p>
            <h3>Features</h3>
            <ul>
              <li><b>Full <code>.klx</code> Syntax Highlighting</b>: <code>import</code>, <code>as</code>, <code>prelude</code>, <code>sources</code>, <code>paper</code>, <code>extract</code>, <code>anthology</code>, <code>slides</code>, <code>exam</code></li>
              <li><b>Formal Proof &amp; Symbolic CAS Blocks</b>: <code>@formal</code>, <code>@verify</code>, <code>@check_eq</code>, <code>identity</code>, <code>series</code>, <code>matrix</code>, <code>units</code>, <code>siunitx</code></li>
              <li><b>Package Imports &amp; Verification Statuses</b>: <code>import "pkg:..."</code>, theorem labels (<code>thm:</code>, <code>lem:</code>, <code>prop:</code>, <code>cor:</code>, <code>def:</code>, <code>eq:</code>), and statuses (<code>verified</code>, <code>axiom-dependent</code>, <code>sorry</code>, <code>Admitted</code>)</li>
              <li><b>Scientific Providers &amp; Modifiers</b>: <code>arxiv:</code>, <code>doi:</code>, <code>isbn:</code>, <code>hal:</code>, <code>oeis:</code> with <code>!retry(n)</code>, <code>!sha256("...")</code>, <code>!blake3("...")</code>, <code>!bib("...")</code>, and <code>!pin</code></li>
              <li><b>Embedded LaTeX Highlighting</b>: Full LaTeX syntax highlighting inside <code>```tex ... ```</code> <code>prelude</code> blocks via TextMate bundle</li>
              <li><b>Control Flow &amp; CLI Flags</b>: <code>for</code>, <code>in</code>, <code>if</code>, <code>else</code>, ranges (<code>1..=4</code>), <code>cli.anonymize</code>, <code>cli.solutions</code>, <code>cli.locked</code></li>
            </ul>
        """.trimIndent()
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
