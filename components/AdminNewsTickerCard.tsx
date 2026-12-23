import React from "react";
import { Alert, Pressable, Text, TextInput, View } from "react-native";

export function AdminNewsTickerCard({ serverBase }: { serverBase: string }) {
  const [usd, setUsd] = React.useState("89,500");
  const [eur, setEur] = React.useState("");
  const [gold, setGold] = React.useState("");
  const [silver, setSilver] = React.useState("");
  const [oil, setOil] = React.useState("");
  const [p95, setP95] = React.useState("");
  const [p98, setP98] = React.useState("");
  const [diesel, setDiesel] = React.useState("");
  const [gas, setGas] = React.useState("");
  const [notes, setNotes] = React.useState("");
  const [active, setActive] = React.useState(true);
  const [fetching, setFetching] = React.useState(false);
  const [saving, setSaving] = React.useState(false);

  const fetchOnlinePrices = async () => {
    setFetching(true);
    try {
      const res = await fetch(`${serverBase}/api/admin/fetch-live-prices`);
      const data = await res.json();
      if (data && data.ok && data.fields) {
        const f = data.fields;
        if (f.usd) setUsd(String(f.usd));
        if (f.eur) setEur(String(f.eur));
        if (f.gold) setGold(String(f.gold));
        if (f.silver) setSilver(String(f.silver));
        if (f.oil) setOil(String(f.oil));
        if (f.p95) setP95(String(f.p95));
        if (f.p98) setP98(String(f.p98));
        if (f.diesel) setDiesel(String(f.diesel));
        if (f.gas) setGas(String(f.gas));
        if (f.notes) setNotes(String(f.notes));
        Alert.alert("تم الجلب", "تمت تعبئة الأسعار المتوفرة أونلاين؛ أضف ملاحظاتك أو عدّل أي خانة ثم اضغط نشر.");
      } else {
        Alert.alert("تنبيه", "تعذر جلب الأسعار أونلاين حالياً.");
      }
    } catch {
      Alert.alert("خطأ", "تعذر الاتصال بالسيرفر");
    } finally {
      setFetching(false);
    }
  };

  const buildTickerString = () => {
    const items = [
      usd.trim() ? `الدولار: ${usd.trim()} ل.ل` : "",
      eur.trim() ? `اليورو: ${eur.trim()} ل.ل` : "",
      gold.trim() ? `الذهب: $${gold.trim()}` : "",
      silver.trim() ? `الفضة: $${silver.trim()}` : "",
      oil.trim() ? `برميل النفط: $${oil.trim()}` : "",
      p95.trim() ? `بنزين 95: ${p95.trim()} ل.ل` : "",
      p98.trim() ? `بنزين 98: ${p98.trim()} ل.ل` : "",
      diesel.trim() ? `ديزل: ${diesel.trim()} ل.ل` : "",
      gas.trim() ? `الغاز: ${gas.trim()} ل.ل` : "",
      notes.trim() ? `ملاحظات: ${notes.trim()}` : "",
    ].filter(Boolean);
    return items.join("   •   ");
  };

  const publishTicker = async (nextActive: boolean) => {
    const formatted = buildTickerString();
    if (nextActive && !formatted) {
      Alert.alert("تنبيه", "أدخل سعراً أو ملاحظة واحدة على الأقل قبل النشر.");
      return;
    }
    setSaving(true);
    try {
      const res = await fetch(`${serverBase}/api/admin/set-news-ticker`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text: formatted,
          active: nextActive,
          fields: { usd, eur, gold, silver, oil, p95, p98, diesel, gas, notes },
        }),
      });
      const data = await res.json();
      if (data && data.ok) {
        setActive(nextActive);
        Alert.alert("تم النشر", nextActive ? "تم تحديث الشريط الإخباري للمستخدمين بنجاح!" : "تم إخفاء الشريط الإخباري.");
      }
    } catch {
      Alert.alert("خطأ", "تعذر حفظ الشريط الإخباري");
    } finally {
      setSaving(false);
    }
  };

  const rowInput = (label: string, val: string, setter: (v: string) => void, ph: string) => (
    <View style={{ flexDirection: "row-reverse", alignItems: "center", marginBottom: 7, gap: 8 }}>
      <Text style={{ width: 92, fontSize: 12, fontWeight: "700", color: "#183A2C", textAlign: "right" }}>{label}</Text>
      <TextInput
        value={val}
        onChangeText={setter}
        placeholder={ph}
        placeholderTextColor="#8AA096"
        style={{ flex: 1, backgroundColor: "#F5F9F7", color: "#12261E", borderWidth: 1, borderColor: "#C8DAD1", borderRadius: 9, paddingHorizontal: 10, paddingVertical: 7, textAlign: "right", fontSize: 13 }}
      />
    </View>
  );

  return (
    <View style={{ backgroundColor: "#FFFFFF", borderRadius: 16, padding: 14, marginBottom: 14, borderWidth: 1, borderColor: "#D6E4DD" }}>
      <Text style={{ fontSize: 15, fontWeight: "800", color: "#143528", textAlign: "right", marginBottom: 8 }}>
        إدارة الشريط الإخباري والأسعار اليومية
      </Text>

      <Pressable
        onPress={fetchOnlinePrices}
        disabled={fetching}
        style={{ backgroundColor: "#EDF6F1", borderWidth: 1, borderColor: "#1F7A54", borderRadius: 10, paddingVertical: 10, alignItems: "center", marginBottom: 12 }}
      >
        <Text style={{ color: "#143528", fontSize: 13, fontWeight: "800" }}>
          {fetching ? "جاري جلب الأسعار أونلاين..." : "جلب الأسعار تلقائياً أونلاين"}
        </Text>
      </Pressable>

      {rowInput("الدولار (ل.ل)", usd, setUsd, "89,500")}
      {rowInput("اليورو (ل.ل)", eur, setEur, "95,800")}
      {rowInput("الذهب ($)", gold, setGold, "سعر الأونصة")}
      {rowInput("الفضة ($)", silver, setSilver, "سعر الأونصة")}
      {rowInput("برميل النفط ($)", oil, setOil, "سعر البرميل")}
      {rowInput("بنزين 95", p95, setP95, "السعر بالليرة")}
      {rowInput("بنزين 98", p98, setP98, "السعر بالليرة")}
      {rowInput("الديزل", diesel, setDiesel, "السعر بالليرة")}
      {rowInput("قارورة الغاز", gas, setGas, "السعر بالليرة")}
      {rowInput("ملاحظات المدير", notes, setNotes, "اكتب أي ملاحظة أو خبر للمستخدمين")}

      <View style={{ flexDirection: "row-reverse", gap: 8, marginTop: 8 }}>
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
