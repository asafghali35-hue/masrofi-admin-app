import React from "react";
import { Alert, Pressable, Text, TextInput, View } from "react-native";

export function AdminNewsTickerCard({ serverBase }: { serverBase: string }) {
  const [tickerText, setTickerText] = React.useState("");
  const [active, setActive] = React.useState(true);
  const [fetching, setFetching] = React.useState(false);
  const [saving, setSaving] = React.useState(false);

  React.useEffect(() => {
    fetch(`${serverBase}/api/news-ticker`)
      .then((r) => r.json())
      .then((d) => {
        if (d && d.ok) {
          setTickerText(String(d.text || ""));
          setActive(d.active !== false);
        }
      })
      .catch(() => {});
  }, [serverBase]);

  const fetchOnlinePrices = async () => {
    setFetching(true);
    try {
      const res = await fetch(`${serverBase}/api/admin/fetch-live-prices`);
      const data = await res.json();
      if (data && data.ok && data.suggestedText) {
        setTickerText(String(data.suggestedText));
        Alert.alert("تم الجلب", "تم جلب الأسعار المتاحة أونلاين؛ يمكنك تعديل أي سعر يدوياً قبل الضغط على نشر.");
      } else {
        Alert.alert("تنبيه", "تعذر جلب الأسعار أونلاين، يمكنك إدخالها يدوياً.");
      }
    } catch {
      Alert.alert("خطأ", "تعذر الاتصال بالسيرفر");
    } finally {
      setFetching(false);
    }
  };

  const publishTicker = async (nextActive: boolean) => {
    setSaving(true);
    try {
      const res = await fetch(`${serverBase}/api/admin/set-news-ticker`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: tickerText.trim(), active: nextActive }),
      });
      const data = await res.json();
      if (data && data.ok) {
        setActive(nextActive);
        Alert.alert("تم الحفظ", nextActive ? "تم نشر الأسعار في الشريط الإخباري للمستخدمين بنجاح!" : "تم إخفاء الشريط الإخباري.");
      }
    } catch {
      Alert.alert("خطأ", "تعذر حفظ الشريط الإخباري");
    } finally {
      setSaving(false);
    }
  };

  return (
    <View style={{ backgroundColor: "#FFFFFF", borderRadius: 16, padding: 14, marginBottom: 14, borderWidth: 1, borderColor: "#D6E4DD" }}>
      <Text style={{ fontSize: 15, fontWeight: "800", color: "#143528", textAlign: "right", marginBottom: 8 }}>
        الشريط الإخباري والأسعار اليومية (تلقائي أونلاين أو يدوي)
      </Text>

      <Pressable
        onPress={fetchOnlinePrices}
        disabled={fetching}
        style={{ backgroundColor: "#EDF6F1", borderWidth: 1, borderColor: "#1F7A54", borderRadius: 10, paddingVertical: 10, alignItems: "center", marginBottom: 10 }}
      >
        <Text style={{ color: "#143528", fontSize: 13, fontWeight: "800" }}>
          {fetching ? "جاري جلب الأسعار أونلاين..." : "جلب الأسعار تلقائياً من مصادر أونلاين"}
        </Text>
      </Pressable>

      <TextInput
        value={tickerText}
        onChangeText={setTickerText}
        placeholder="اكتب أو عدّل أسعار الدولار، اليورو، الذهب، الفضة، الوقود، الخبز، والفاكهة..."
        placeholderTextColor="#7E968C"
        multiline
        numberOfLines={3}
        style={{ backgroundColor: "#F5F9F7", color: "#12261E", borderWidth: 1, borderColor: "#C8DAD1", borderRadius: 10, paddingHorizontal: 12, paddingVertical: 9, textAlign: "right", minHeight: 74, marginBottom: 10 }}
      />

      <View style={{ flexDirection: "row-reverse", gap: 8 }}>
        <Pressable
          onPress={() => publishTicker(true)}
          disabled={saving}
          style={{ flex: 2, backgroundColor: "#1F7A54", borderRadius: 10, paddingVertical: 11, alignItems: "center" }}
        >
          <Text style={{ color: "#FFFFFF", fontSize: 13, fontWeight: "800" }}>
            {saving ? "جاري النشر..." : "نشر وتحديث الشريط"}
          </Text>
        </Pressable>
        <Pressable
          onPress={() => publishTicker(!active)}
          disabled={saving}
          style={{ flex: 1, backgroundColor: active ? "#6E7F78" : "#2E7D5B", borderRadius: 10, paddingVertical: 11, alignItems: "center" }}
        >
          <Text style={{ color: "#FFFFFF", fontSize: 12, fontWeight: "700" }}>
            {active ? "إخفاء الشريط" : "إظهار الشريط"}
          </Text>
        </Pressable>
      </View>
    </View>
  );
}
