package app.silatalrahim.organizer;

import android.Manifest;
import android.app.AlarmManager;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.os.Build;
import androidx.core.app.NotificationCompat;
import androidx.core.content.ContextCompat;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;
import java.util.Calendar;
import org.json.JSONArray;
import org.json.JSONObject;

@CapacitorPlugin(
    name = "WiddReminders",
    permissions = {
        @Permission(
            alias = "notifications",
            strings = { Manifest.permission.POST_NOTIFICATIONS }
        )
    }
)
public class RemindersPlugin extends Plugin {
    private static final String PREFS_NAME = "widd_reminders_prefs";
    private static final String KEY_PAYLOAD = "scheduled_payload";
    private static final int MAX_IDS_KEY_COUNT = 25;

    @PluginMethod
    public void checkPermission(PluginCall call) {
        boolean granted = Build.VERSION.SDK_INT < Build.VERSION_CODES.TIRAMISU ||
            ContextCompat.checkSelfPermission(getContext(), Manifest.permission.POST_NOTIFICATIONS)
                == PackageManager.PERMISSION_GRANTED;
        JSObject ret = new JSObject();
        ret.put("granted", granted);
        call.resolve(ret);
    }

    @PluginMethod
    public void requestPermission(PluginCall call) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.TIRAMISU) {
            JSObject ret = new JSObject();
            ret.put("granted", true);
            call.resolve(ret);
            return;
        }
        if (ContextCompat.checkSelfPermission(getContext(), Manifest.permission.POST_NOTIFICATIONS)
            == PackageManager.PERMISSION_GRANTED) {
            JSObject ret = new JSObject();
            ret.put("granted", true);
            call.resolve(ret);
            return;
        }
        requestPermissionForAlias("notifications", call, "permissionCallback");
    }

    @PermissionCallback
    private void permissionCallback(PluginCall call) {
        boolean granted = Build.VERSION.SDK_INT < Build.VERSION_CODES.TIRAMISU ||
            ContextCompat.checkSelfPermission(getContext(), Manifest.permission.POST_NOTIFICATIONS)
                == PackageManager.PERMISSION_GRANTED;
        JSObject ret = new JSObject();
        ret.put("granted", granted);
        call.resolve(ret);
    }

    @PluginMethod
    public void scheduleAll(PluginCall call) {
        JSArray items = call.getArray("items", new JSArray());
        Context context = getContext();
        SharedPreferences prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
        prefs.edit().putString(KEY_PAYLOAD, items.toString()).apply();

        int count = rescheduleFromPrefs(context);
        JSObject ret = new JSObject();
        ret.put("scheduled", count);
        call.resolve(ret);
    }

    @PluginMethod
    public void sendTest(PluginCall call) {
        Context context = getContext();
        ReminderReceiver.ensureChannel(context);

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU &&
            ContextCompat.checkSelfPermission(context, Manifest.permission.POST_NOTIFICATIONS)
                != PackageManager.PERMISSION_GRANTED) {
            call.reject("permission_denied");
            return;
        }

        Intent launchIntent = new Intent(context, MainActivity.class);
        launchIntent.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        PendingIntent contentIntent = PendingIntent.getActivity(
            context,
            9999,
            launchIntent,
            PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );

        NotificationCompat.Builder builder = new NotificationCompat.Builder(context, ReminderReceiver.CHANNEL_ID)
            .setSmallIcon(R.mipmap.ic_launcher)
            .setContentTitle("ود • إشعار تجريبي")
            .setContentText("تذكيراتك اليومية تعمل بنجاح — سنذكّرك بلطف بالاطمئنان على أهلك.")
            .setPriority(NotificationCompat.PRIORITY_DEFAULT)
            .setAutoCancel(true)
            .setContentIntent(contentIntent);

        NotificationManager nm = (NotificationManager) context.getSystemService(Context.NOTIFICATION_SERVICE);
        if (nm != null) {
            nm.notify(9999, builder.build());
        }
        call.resolve();
    }

    public static int rescheduleFromPrefs(Context context) {
        ReminderReceiver.ensureChannel(context);
        AlarmManager am = (AlarmManager) context.getSystemService(Context.ALARM_SERVICE);
        if (am == null) return 0;

        // Cancel previous alarms
        for (int i = 0; i < MAX_IDS_KEY_COUNT; i++) {
            int reqId = 2000 + i;
            Intent cancelIntent = new Intent(context, ReminderReceiver.class);
            PendingIntent pi = PendingIntent.getBroadcast(
                context,
                reqId,
                cancelIntent,
                PendingIntent.FLAG_NO_CREATE | PendingIntent.FLAG_IMMUTABLE
            );
            if (pi != null) {
                am.cancel(pi);
                pi.cancel();
            }
        }

        SharedPreferences prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
        String raw = prefs.getString(KEY_PAYLOAD, "[]");
        int scheduled = 0;

        try {
            JSONArray arr = new JSONArray(raw);
            int limit = Math.min(arr.length(), MAX_IDS_KEY_COUNT);
            long now = System.currentTimeMillis();

            for (int i = 0; i < limit; i++) {
                JSONObject obj = arr.optJSONObject(i);
                if (obj == null) continue;

                int hour = obj.optInt("hour", 20);
                int minute = obj.optInt("minute", 0);
                int weekday = obj.optInt("weekday", -1); // -1 means daily, 0=Sun..6=Sat
                String title = obj.optString("title", "ود • وقت الاطمئنان");
                String body = obj.optString("body", "لديك أحباب يستحقون سؤالاً لطيفاً اليوم.");

                Calendar cal = Calendar.getInstance();
                cal.set(Calendar.HOUR_OF_DAY, hour);
                cal.set(Calendar.MINUTE, minute);
                cal.set(Calendar.SECOND, 0);
                cal.set(Calendar.MILLISECOND, 0);

                if (weekday >= 0 && weekday <= 6) {
                    int androidDay = weekday + 1; // Calendar.SUNDAY is 1
                    cal.set(Calendar.DAY_OF_WEEK, androidDay);
                    if (cal.getTimeInMillis() <= now) {
                        cal.add(Calendar.DAY_OF_YEAR, 7);
                    }
                } else {
                    if (cal.getTimeInMillis() <= now) {
                        cal.add(Calendar.DAY_OF_YEAR, 1);
                    }
                }

                int reqId = 2000 + i;
                Intent alarmIntent = new Intent(context, ReminderReceiver.class);
                alarmIntent.putExtra(ReminderReceiver.EXTRA_ID, reqId);
                alarmIntent.putExtra(ReminderReceiver.EXTRA_TITLE, title);
                alarmIntent.putExtra(ReminderReceiver.EXTRA_BODY, body);

                PendingIntent pi = PendingIntent.getBroadcast(
                    context,
                    reqId,
                    alarmIntent,
                    PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
                );

                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                    am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, cal.getTimeInMillis(), pi);
                } else {
                    am.set(AlarmManager.RTC_WAKEUP, cal.getTimeInMillis(), pi);
                }
                scheduled++;
            }
        } catch (Exception ignored) {
        }

        return scheduled;
    }
}
