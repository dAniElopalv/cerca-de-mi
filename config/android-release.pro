# SDK 58 / AGP 9: these classes are instantiated by reflection at startup.
# R8 full mode must preserve the no-argument constructors explicitly.
# https://github.com/expo/expo/issues/52173
-keep class * extends androidx.room.RoomDatabase {
  <init>();
}
-keep class * extends androidx.work.InputMerger {
  <init>();
}
