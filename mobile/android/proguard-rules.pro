# 3.1: R8 shrinks and optimises the Android app (Google Play's "DEX code optimisation" warning).
# Python (Chaquopy) reaches these Java classes by name while the app runs, which R8 can't see, so they are kept whole.
# Everything else (mainly the Google ads library) is shrunk. The build workflow adds this file to the app's rules.
-keep class com.chaquo.** { *; }
-keep class org.beeware.** { *; }
-keep class toga_android.** { *; }
-keep class io.github.beedoelomda.** { *; }
-keep class androidx.** { *; }
-keep interface androidx.** { *; }
-keep class com.google.android.material.** { *; }
-dontwarn **
