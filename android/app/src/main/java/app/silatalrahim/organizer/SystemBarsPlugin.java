package app.silatalrahim.organizer;

import android.graphics.Color;
import android.view.Window;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

@CapacitorPlugin(name = "SystemBarsTheme")
public class SystemBarsPlugin extends Plugin {

    @PluginMethod
    public void setDarkMode(PluginCall call) {
        Boolean isDarkObj = call.getBoolean("isDark", false);
        boolean isDark = Boolean.TRUE.equals(isDarkObj);
        String colorHex = call.getString("color", isDark ? "#0B1117" : "#F3F7F6");

        getActivity().runOnUiThread(() -> {
            Window window = getActivity().getWindow();
            try {
                int color = Color.parseColor(colorHex);
                window.setStatusBarColor(color);
                window.setNavigationBarColor(color);
            } catch (IllegalArgumentException ignored) {
            }
            WindowInsetsControllerCompat controller =
                WindowCompat.getInsetsController(window, window.getDecorView());
            if (controller != null) {
                controller.setAppearanceLightStatusBars(!isDark);
                controller.setAppearanceLightNavigationBars(!isDark);
            }
            call.resolve();
        });
    }
}
