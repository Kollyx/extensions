package dev.kollyx;

import com.intellij.ide.plugins.PluginManager;
import com.intellij.openapi.extensions.PluginDescriptor;
import org.jetbrains.annotations.NotNull;
import org.jetbrains.plugins.textmate.api.TextMateBundleProvider;

import java.util.List;

/**
 * Registers the Kollyx grammar with the TextMate plugin. The bundle ships as plain files in the
 * {@code textmate} directory of the installed plugin (see {@code prepareSandbox} in the build script),
 * because TextMate cannot read it from inside the jar.
 */
public final class KollyxTextMateBundleProvider implements TextMateBundleProvider {
    @Override
    public @NotNull List<PluginBundle> getBundles() {
        PluginDescriptor plugin = PluginManager.getPluginByClass(KollyxTextMateBundleProvider.class);
        if (plugin == null) {
            return List.of();
        }
        return List.of(new PluginBundle("Kollyx", plugin.getPluginPath().resolve("textmate")));
    }
}
