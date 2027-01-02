P=io.github.beedoelomda.beedotrade
adb install -r -g out/*.apk
adb shell settings put system font_scale $FONT
[ "$FONT" = 2.0 ] && adb shell settings put secure high_text_contrast_enabled 1
adb logcat -b all -c; adb logcat -b all -G 16M
for round in 1 2 3; do
  adb shell pm clear $P >/dev/null; adb shell pm grant $P android.permission.POST_NOTIFICATIONS
  adb shell monkey -p $P -c android.intent.category.LAUNCHER 1 >/dev/null 2>&1
  for s in $(seq 1 12); do
    sleep 5
    adb shell uiautomator dump /sdcard/u.xml >/dev/null 2>&1
    case $s in 3|5|7) adb shell input tap 874 2174 ;; esac
    echo "round $round $((s*5))s pid=$(adb shell pidof $P) front=$(adb shell dumpsys activity activities | grep -m1 -oE 'topResumedActivity.*' | grep -oE '[a-z.]+/[A-Za-z.]+')"
  done
done
echo "== exit info"; adb shell dumpsys activity exit-info $P | grep -E "timestamp|reason|description|importance|pss" | head -60
echo "== events"; adb logcat -b events -d | grep -E "am_kill|am_proc_died|am_crash|am_anr|wm_finish|wm_destroy|wm_relaunch|wm_on_stop" | grep -E "beedo|webview|launcher" | head -40
echo "== main"; adb logcat -b main,system,crash -d | grep -iE "lowmemorykiller|lmkd|Force (stopping|finishing)|Killing .*(beedo|webview)|has died|Fatal signal|F DEBUG|chromium.*(ERROR|FATAL)|FATAL EXC" | head -50
adb shell cat /proc/meminfo | head -3
