import { trpc } from "@/lib/trpc";
import { useStamp } from "@/hooks/useStamp";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import {
  MapPin,
  CalendarDays,
  User,
  UtensilsCrossed,
  Star,
  Gift,
  Clock,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { useMemo } from "react";

function formatDate(date: Date | string | null | undefined): string {
  if (!date) return "未定";
  const d = new Date(date);
  return d.toLocaleDateString("ja-JP", {
    year: "numeric",
    month: "long",
    day: "numeric",
    weekday: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function StampCard({
  count,
  goal,
  canStampToday,
}: {
  count: number;
  goal: number;
  canStampToday: boolean;
}) {
  const isGoalReached = count >= goal;
  const displayCount = Math.min(count, goal);

  const stamps = useMemo(() => {
    return Array.from({ length: goal }, (_, i) => i);
  }, [goal]);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Star className="h-5 w-5 text-warm-600" />
          <h2 className="text-lg font-semibold text-foreground">スタンプカード</h2>
        </div>
        <Badge
          variant={isGoalReached ? "default" : "secondary"}
          className={isGoalReached ? "bg-warm-600 text-white" : ""}
        >
          {displayCount} / {goal}
        </Badge>
      </div>

      <div className="grid grid-cols-5 gap-2 sm:gap-3">
        {stamps.map((i) => {
          const isFilled = i < displayCount;
          return (
            <motion.div
              key={i}
              initial={false}
              animate={isFilled ? { scale: [1, 1.2, 1] } : {}}
              transition={{ duration: 0.3 }}
              className={`aspect-square rounded-xl flex items-center justify-center border-2 transition-all duration-300 ${
                isFilled
                  ? "bg-gradient-to-br from-warm-500 to-warm-600 border-warm-600 shadow-md"
                  : "bg-stamp-empty border-border"
              }`}
            >
              {isFilled ? (
                <Star className="h-5 w-5 sm:h-6 sm:w-6 text-white fill-white" />
              ) : (
                <span className="text-xs text-muted-foreground">{i + 1}</span>
              )}
            </motion.div>
          );
        })}
      </div>

      {/* Progress bar */}
      <div className="w-full bg-muted rounded-full h-2 overflow-hidden">
        <motion.div
          className="h-full bg-gradient-to-r from-warm-500 to-warm-600 rounded-full"
          initial={{ width: 0 }}
          animate={{ width: `${(displayCount / goal) * 100}%` }}
          transition={{ duration: 0.8, ease: "easeOut" }}
        />
      </div>

      <AnimatePresence>
        {isGoalReached && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="bg-gradient-to-r from-warm-100 to-warm-200 rounded-xl p-4 border border-warm-500/30"
          >
            <div className="flex items-center gap-3">
              <div className="bg-warm-600 rounded-full p-2">
                <Gift className="h-5 w-5 text-white" />
              </div>
              <div>
                <p className="font-semibold text-warm-700">
                  おめでとうございます！
                </p>
                <p className="text-sm text-warm-600">
                  スタンプが{goal}個たまりました。スタッフにこの画面をお見せください。
                </p>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {!canStampToday && !isGoalReached && (
        <p className="text-xs text-muted-foreground text-center">
          <Clock className="inline h-3 w-3 mr-1" />
          本日のスタンプは受取済みです
        </p>
      )}
    </div>
  );
}

export default function Home() {
  const { data: settings, isLoading: settingsLoading } =
    trpc.settings.get.useQuery();
  const { data: foods, isLoading: foodsLoading } = trpc.foods.list.useQuery();
  const { stampCount, canStampToday } = useStamp();

  const stampGoal = settings?.stampGoal ?? 10;

  if (settingsLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
          className="h-8 w-8 border-3 border-warm-600 border-t-transparent rounded-full"
        />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="bg-gradient-to-br from-warm-600 to-warm-700 text-white">
        <div className="container py-8 sm:py-10">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="text-center space-y-2"
          >
            <div className="inline-flex items-center gap-2 bg-white/15 rounded-full px-4 py-1.5 text-sm backdrop-blur-sm">
              <UtensilsCrossed className="h-4 w-4" />
              <span>こども食堂</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
              {settings?.shopName || "こども食堂"}
            </h1>
          </motion.div>
        </div>
      </header>

      <main className="container pb-8 -mt-4 space-y-4">
        {/* Shop Image */}
        {settings?.shopImageUrl && (
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.5, delay: 0.1 }}
          >
            <Card className="overflow-hidden border-0 shadow-lg">
              <img
                src={settings.shopImageUrl}
                alt={settings.shopName || "店舗画像"}
                className="w-full h-48 sm:h-56 object-cover"
              />
            </Card>
          </motion.div>
        )}

        {/* Basic Info */}
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.15 }}
        >
          <Card className="shadow-sm border-border/50">
            <CardContent className="p-5 space-y-3">
              {settings?.location && (
                <div className="flex items-start gap-3">
                  <div className="bg-warm-100 rounded-lg p-2 mt-0.5">
                    <MapPin className="h-4 w-4 text-warm-600" />
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground font-medium">開催場所</p>
                    <p className="text-sm font-medium">{settings.location}</p>
                  </div>
                </div>
              )}
              {settings?.ownerName && (
                <div className="flex items-start gap-3">
                  <div className="bg-warm-100 rounded-lg p-2 mt-0.5">
                    <User className="h-4 w-4 text-warm-600" />
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground font-medium">代表者</p>
                    <p className="text-sm font-medium">{settings.ownerName}</p>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </motion.div>

        {/* Event Dates */}
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.2 }}
        >
          <Card className="shadow-sm border-border/50">
            <CardContent className="p-5 space-y-3">
              <div className="flex items-center gap-2 mb-1">
                <CalendarDays className="h-5 w-5 text-warm-600" />
                <h2 className="text-lg font-semibold">開催スケジュール</h2>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="bg-warm-50 rounded-xl p-3.5">
                  <p className="text-xs text-muted-foreground font-medium mb-1">
                    今回の開催
                  </p>
                  <p className="text-sm font-semibold text-warm-700">
                    {formatDate(settings?.eventDate)}
                  </p>
                </div>
                <div className="bg-secondary rounded-xl p-3.5">
                  <p className="text-xs text-muted-foreground font-medium mb-1">
                    次回の開催
                  </p>
                  <p className="text-sm font-semibold">
                    {formatDate(settings?.nextEventDate)}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        {/* Food Menu */}
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.25 }}
        >
          <Card className="shadow-sm border-border/50">
            <CardContent className="p-5">
              <div className="flex items-center gap-2 mb-4">
                <UtensilsCrossed className="h-5 w-5 text-warm-600" />
                <h2 className="text-lg font-semibold">本日のメニュー</h2>
              </div>
              {foodsLoading ? (
                <div className="space-y-3">
                  {[1, 2, 3].map((i) => (
                    <div
                      key={i}
                      className="h-14 bg-muted rounded-lg animate-pulse"
                    />
                  ))}
                </div>
              ) : foods && foods.length > 0 ? (
                <div className="space-y-2">
                  {foods.map((food, index) => (
                    <div key={food.id}>
                      <div className="flex items-center justify-between py-2.5">
                        <div className="flex items-center gap-3">
                          <div className="bg-warm-100 rounded-lg h-10 w-10 flex items-center justify-center">
                            <UtensilsCrossed className="h-4 w-4 text-warm-600" />
                          </div>
                          <div>
                            <p className="font-medium text-sm">{food.name}</p>
                            <p className="text-xs text-muted-foreground">
                              残り {food.quantity} 食
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <Badge
                            variant={food.quantity > 0 ? "secondary" : "destructive"}
                            className="text-xs"
                          >
                            {food.quantity > 0 ? "提供中" : "品切れ"}
                          </Badge>
                          <span className="text-sm font-semibold text-warm-700">
                            {food.price === 0 ? "無料" : `¥${food.price.toLocaleString()}`}
                          </span>
                        </div>
                      </div>
                      {index < foods.length - 1 && <Separator className="opacity-50" />}
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8 text-muted-foreground">
                  <UtensilsCrossed className="h-8 w-8 mx-auto mb-2 opacity-40" />
                  <p className="text-sm">メニューは準備中です</p>
                </div>
              )}
            </CardContent>
          </Card>
        </motion.div>

        {/* Stamp Card */}
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.3 }}
        >
          <Card className="shadow-sm border-border/50">
            <CardContent className="p-5">
              <StampCard
                count={stampCount}
                goal={stampGoal}
                canStampToday={canStampToday}
              />
            </CardContent>
          </Card>
        </motion.div>

        {/* Footer */}
        <div className="text-center pt-4 pb-2">
          <p className="text-xs text-muted-foreground">
            スタンプはQRコードを読み取って受け取れます
          </p>
        </div>
      </main>
    </div>
  );
}
