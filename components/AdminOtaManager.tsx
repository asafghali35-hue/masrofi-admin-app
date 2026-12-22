import React from "react";
import { Alert, Linking, Pressable, Text, TextInput, View } from "react-native";

export function AdminOtaManager({ serverBase }: { serverBase: string }) {
  const [version, setVersion] = React.useState("1.1.0");
  const [notes, setNotes] = React.useState("");
  const [currentCode, setCurrentCode] = React.useState("");
  const [currentVer, setCurrentVer] = React.useState("");
  const [busy, setBusy] = React.useState(false);

  const loadInfo = React.useCallback(async () => {
    try {
      const r = await fetch(`${serverBase}/api/app-update/info`);
      const d = await r.json();
      if (d && d.ok && d.active) {
        setCurrentVer(String(d.version || ""));
      }
    } catch {}
  }, [serverBase]);

  React.useEffect(() => {
    loadInfo();
  }, [loadInfo]);

  const publishUpdateCode = async () => {
    setBusy(true);
    try {
      const code = "UPD-" + Math.floor(1000 + Math.random() * 9000);
      const res = await fetch(`${serverBase}/api/admin/set-update`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          version: version.trim() || "1.1.0",
          notes: notes.trim() || "تحديث وتحسينات جديدة في التطبيق",
          updateCode: code,
          active: true,
        }),
      });
      const data = await res.json();
      if (data && data.ok) {
        setCurrentCode(code);
        setCurrentVer(version.trim() || "1.1.0");
        Alert.alert("تم تفعيل التحديث", `كود التحديث هو: ${code}\nأرسله للمستخدم ليتمكن من التحديث من داخل التطبيق.`);
      } else {
        Alert.alert("خطأ", "تعذر حفظ بيانات التحديث على السيرفر");
      }
    } catch {
      Alert.alert("خطأ", "تعذر الاتصال بالسيرفر");
    } finally {
      setBusy(false);
    }
  };

  const shareCodeWhatsApp = () => {
    if (!currentCode) return;
    const msg = encodeURIComponent(
      `يتوفر تحديث جديد لتطبيق حساباتي (الإصدار ${currentVer}).\nافتح التطبيق واضغط على "تحديث التطبيق" ثم أدخل الكود:\n${currentCode}`
    );
    const url = ["https://", "wa.me/?text=", msg].join("");
    Linking.openURL(url).catch(() => {});
  };

  return (
    <View style={{ backgroundColor: "#FFFFFF", borderRadius: 16, padding: 14, marginBottom: 14, borderWidth: 1, borderColor: "#D6E4DD" }}>
      <Text style={{ fontSize: 15, fontWeight: "800", color: "#143528", textAlign: "right", marginBottom: 8 }}>
        إصدار تحديث فوري للتطبيق (بكود للمستخدمين)
      </Text>
      <TextInput
        value={version}
        onChangeText={setVersion}
        placeholder="رقم الإصدار الجديد (مثل 1.1.0)"
        placeholderTextColor="#7E968C"
        style={{ backgroundColor: "#F5F9F7", color: "#12261E", borderWidth: 1, borderColor: "#C8DAD1", borderRadius: 10, paddingHorizontal: 12, paddingVertical: 9, textAlign: "right", marginBottom: 8 }}
      />
      <TextInput
        value={notes}
        onChangeText={setNotes}
        placeholder="وصف الميزة الجديدة في التحديث..."
        placeholderTextColor="#7E968C"
        style={{ backgroundColor: "#F5F9F7", color: "#12261E", borderWidth: 1, borderColor: "#C8DAD1", borderRadius: 10, paddingHorizontal: 12, paddingVertical: 9, textAlign: "right", marginBottom: 10 }}
      />
      <Pressable
        onPress={publishUpdateCode}
        disabled={busy}
        style={{ backgroundColor: "#1F7A54", borderRadius: 10, paddingVertical: 11, alignItems: "center" }}
      >
        <Text style={{ color: "#FFFFFF", fontSize: 13, fontWeight: "800" }}>
          {busy ? "جاري التوليد والحفظ..." : "توليد كود تحديث فوري وتفعيله"}
        </Text>
      </Pressable>

      {currentCode ? (
        <View style={{ marginTop: 10, backgroundColor: "#EDF6F1", borderRadius: 10, padding: 10, borderWidth: 1, borderColor: "#B7D6C6", flexDirection: "row-reverse", justifyContent: "space-between", alignItems: "center" }}>
          <Text style={{ color: "#143528", fontSize: 14, fontWeight: "800" }}>الكود: {currentCode}</Text>
          <Pressable onPress={shareCodeWhatsApp} style={{ backgroundColor: "#1F7A54", borderRadius: 8, paddingHorizontal: 12, paddingVertical: 6 }}>
            <Text style={{ color: "#FFFFFF", fontSize: 12, fontWeight: "700" }}>إرسال عبر واتساب</Text>
          </Pressable>
        </View>
      ) : null}
    </View>
  );
}
