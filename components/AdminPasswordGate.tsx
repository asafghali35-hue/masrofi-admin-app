import React from "react";
import { Pressable, Text, TextInput, View } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";

export function AdminPasswordGate({ children }: { children: React.ReactNode }) {
  const [unlocked, setUnlocked] = React.useState(false);
  const [savedPass, setSavedPass] = React.useState<string | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [inputPass, setInputPass] = React.useState("");
  const [confirmPass, setConfirmPass] = React.useState("");
  const [changingPass, setChangingPass] = React.useState(false);
  const [errMsg, setErrMsg] = React.useState("");

  React.useEffect(() => {
    AsyncStorage.getItem("masrofi_admin_lock_password")
      .then((val) => { setSavedPass(val && val.trim() ? val : null); setLoading(false); })
      .catch(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <View style={{ flex: 1, backgroundColor: "#0B1612", alignItems: "center", justifyContent: "center" }}>
        <Text style={{ color: "#D4AF37", fontSize: 16, fontWeight: "700" }}>جاري التحقق...</Text>
      </View>
    );
  }

  if (!unlocked || changingPass) {
    const isSetup = !savedPass || changingPass;
    const handleUnlockOrSave = async () => {
      setErrMsg("");
      const clean = inputPass.trim();
      if (isSetup) {
        if (clean.length < 4) { setErrMsg("كلمة المرور يجب أن تكون 4 أحرف أو أرقام على الأقل"); return; }
        if (clean !== confirmPass.trim()) { setErrMsg("كلمتا المرور غير متطابقتين"); return; }
        await AsyncStorage.setItem("masrofi_admin_lock_password", clean).catch(() => {});
        setSavedPass(clean);
        setInputPass("");
        setConfirmPass("");
        setChangingPass(false);
        setUnlocked(true);
      } else {
        if (clean === savedPass) {
          setInputPass("");
          setUnlocked(true);
        } else {
          setErrMsg("كلمة المرور غير صحيحة");
        }
      }
    };

    return (
      <View style={{ flex: 1, backgroundColor: "#0B1612", justifyContent: "center", padding: 24 }}>
        <View style={{ backgroundColor: "#13261F", borderRadius: 20, padding: 22, borderWidth: 1, borderColor: "#25463A" }}>
          <Text style={{ color: "#D4AF37", fontSize: 20, fontWeight: "800", textAlign: "center", marginBottom: 6 }}>
            {isSetup ? (changingPass ? "تغيير كلمة مرور الإدارة" : "تعيين كلمة مرور للإدارة") : "قفل لوحة الإدارة"}
          </Text>
          <Text style={{ color: "#A3B8B0", fontSize: 13, textAlign: "center", marginBottom: 18 }}>
            {isSetup ? "أنشئ كلمة مرور لحماية لوحة التحكم والمشتركين" : "أدخل كلمة مرور الإدارة للمتابعة"}
          </Text>
          <TextInput
            value={inputPass}
            onChangeText={setInputPass}
            placeholder="كلمة المرور"
            placeholderTextColor="#6E857D"
            secureTextEntry
            style={{ backgroundColor: "#0B1612", color: "#FFFFFF", borderWidth: 1, borderColor: "#2E5446", borderRadius: 12, paddingHorizontal: 14, paddingVertical: 12, textAlign: "right", marginBottom: 12 }}
          />
          {isSetup && (
            <TextInput
              value={confirmPass}
              onChangeText={setConfirmPass}
              placeholder="تأكيد كلمة المرور"
              placeholderTextColor="#6E857D"
              secureTextEntry
              style={{ backgroundColor: "#0B1612", color: "#FFFFFF", borderWidth: 1, borderColor: "#2E5446", borderRadius: 12, paddingHorizontal: 14, paddingVertical: 12, textAlign: "right", marginBottom: 12 }}
            />
          )}
          {errMsg ? <Text style={{ color: "#FF7A7A", fontSize: 13, textAlign: "center", marginBottom: 10 }}>{errMsg}</Text> : null}
          <Pressable onPress={handleUnlockOrSave} style={{ backgroundColor: "#1F7A54", borderRadius: 12, paddingVertical: 13, alignItems: "center" }}>
            <Text style={{ color: "#FFFFFF", fontSize: 15, fontWeight: "800" }}>
              {isSetup ? "حفظ والدخول" : "دخول الإدارة"}
            </Text>
          </Pressable>
          {changingPass && (
            <Pressable onPress={() => { setChangingPass(false); setErrMsg(""); }} style={{ marginTop: 10, alignItems: "center", paddingVertical: 8 }}>
              <Text style={{ color: "#A3B8B0", fontSize: 13 }}>إلغاء</Text>
            </Pressable>
          )}
        </View>
      </View>
    );
  }

  return (
    <View style={{ flex: 1 }}>
      {children}
      <Pressable
        onPress={() => { setChangingPass(true); setInputPass(""); setConfirmPass(""); }}
        style={{ position: "absolute", top: 44, left: 16, backgroundColor: "#162C24", borderWidth: 1, borderColor: "#2C5244", borderRadius: 10, paddingHorizontal: 10, paddingVertical: 6, zIndex: 50 }}
      >
        <Text style={{ color: "#D4AF37", fontSize: 11, fontWeight: "700" }}>تغيير كلمة المرور</Text>
      </Pressable>
    </View>
  );
}
