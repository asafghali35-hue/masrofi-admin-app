import { View, type ViewProps } from "react-native";
import { SafeAreaView, type Edge } from "react-native-safe-area-context";
import { cn } from "@/lib/utils";

export interface ScreenContainerProps extends ViewProps {
  edges?: Edge[];
  className?: string;
  containerClassName?: string;
  safeAreaClassName?: string;
}

export function ScreenContainer({
  children,
  edges = ["top", "left", "right"],
  className,
  containerClassName,
  safeAreaClassName,
  style,
  ...props
}: ScreenContainerProps) {
  const isDarkGreen =
    containerClassName?.includes("173D32") ||
    safeAreaClassName?.includes("173D32");
  const bgColor = isDarkGreen ? "#173D32" : "#F3F6F5";

  return (
    <View
      className={cn("flex-1", "bg-background", containerClassName)}
      style={[{ flex: 1, backgroundColor: bgColor }, props.style]}
      {...props}
    >
      <SafeAreaView
        edges={edges}
        className={cn("flex-1", safeAreaClassName)}
        style={[{ flex: 1, backgroundColor: bgColor }, style]}
      >
        <View
          className={cn("flex-1", className)}
          style={{ flex: 1 }}
        >
          {children}
        </View>
      </SafeAreaView>
    </View>
  );
}
