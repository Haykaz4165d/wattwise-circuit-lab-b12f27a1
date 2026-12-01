import { Lightbulb, Sparkles, Zap } from "lucide-react";
import ledPhysics from "@/assets/led-physics-explanation.asset.json";
import { Kicker, SlideLayout, delay } from "./SlideLayout";

const stages = [
  { num: "01", text: "p և n կիսահաղորդչային շերտեր" },
  { num: "02", text: "Ֆոտոնների ճառագայթում" },
  { num: "03", text: "Էլեկտրականից՝ լուսային էներգիա" },
];

export function LedPhysicsDetailSlide() {
  return (
    <SlideLayout>
      <div className="absolute left-[100px] top-[72px] flex w-[560px] flex-col items-start">
        <Kicker tone="led">
          <Lightbulb className="h-6 w-6" /> Լուսավորության ֆիզիկա
        </Kicker>
        <h2 className="slide-title a-rise mt-6" style={delay(120)}>
          <span className="text-gradient-save">LED</span> լամպերի աշխատանքի ֆիզիկական սկզբունքը
        </h2>

        {/* 3D orbiting photon atom accent */}
        <div className="a-zoom mt-6 flex items-center gap-5" style={delay(260)}>
          <div className="relative h-[100px] w-[100px] shrink-0 perspective preserve-3d">
            <div className="orbit" />
            <div className="orbit" style={{ animationDelay: "-2s", transform: "rotateX(70deg) rotateY(60deg)" }} />
            <div className="orbit" style={{ animationDelay: "-4s", transform: "rotateX(70deg) rotateY(-60deg)" }} />
            <div className="pulse-glow bg-save absolute left-1/2 top-1/2 flex h-11 w-11 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full text-accent-foreground shadow-lg">
              <Zap className="h-5 w-5" />
            </div>
          </div>
          <p className="slide-caption text-muted-foreground">
            Էլեկտրալյումինեսցենցիա՝ ուղիղ լույս առանց թելի շիկացման
          </p>
        </div>

        <div className="mt-6 flex w-full flex-col gap-3">
          {stages.map((s, i) => (
            <div
              key={s.num}
              className="glass-card a-flip flex items-center gap-4 rounded-[22px] px-5 py-3"
              style={delay(380 + i * 140)}
            >
              <span className="slide-num text-[26px] font-extrabold text-led">{s.num}</span>
              <span className="slide-caption text-foreground">{s.text}</span>
              <Sparkles className="ml-auto h-5 w-5 shrink-0 text-accent" />
            </div>
          ))}
        </div>
      </div>

      {/* Original untouched LED diagram presented in a gentle 3D floating glass frame */}
      <div className="parallax-front perspective absolute right-[80px] top-[56px] h-[948px] w-[1070px]">
        <div className="pulse-glow pointer-events-none absolute -inset-4 rounded-[44px] bg-accent/10 blur-2xl" />
        <div className="float-3d-gentle h-full w-full">
          <div className="glass-card a-tilt glow-save flex h-full w-full items-center justify-center overflow-hidden rounded-[36px] p-4" style={delay(200)}>
            <img
              src={ledPhysics.url}
              alt="LED լամպերի աշխատանքի վեց փուլերը՝ կիսահաղորդչային կառուցվածք, հոսանքի ուղղություն, էներգիայի արտազատում, լույսի գույն, սպիտակ լույս և էլեկտրալյումինեսցենցիա"
              className="h-full w-full rounded-[24px] object-contain"
            />
          </div>
        </div>
      </div>
    </SlideLayout>
  );
}