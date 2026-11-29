package dev.kollyx;

import com.intellij.ide.FileIconProvider;
import com.intellij.openapi.project.DumbAware;
import com.intellij.openapi.project.Project;
import com.intellij.openapi.util.IconLoader;
import com.intellij.openapi.vfs.VirtualFile;
import org.jetbrains.annotations.NotNull;
import org.jetbrains.annotations.Nullable;

import javax.swing.Icon;

/** Shows the Kollyx icon for {@code .klx} files. The {@code _dark} variant is picked up automatically. */
public final class KollyxFileIconProvider implements FileIconProvider, DumbAware {
    private static final Icon ICON = IconLoader.getIcon("/icons/klx.svg", KollyxFileIconProvider.class);

    @Override
    public @Nullable Icon getIcon(@NotNull VirtualFile file, int flags, @Nullable Project project) {
        return !file.isDirectory() && "klx".equalsIgnoreCase(file.getExtension()) ? ICON : null;
    }
}
