type Props = {
  onStart: () => void;
};

/** First screen: the brand card, then one action into the cabinet. */
export function WelcomeScreen({ onStart }: Props) {
  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-[#101116] text-white">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/brand/sonogyn-avatar.png?v=gold-mark"
        alt="SonoGyn Pro. Интеллектуальная платформа для врачей."
        className="min-h-0 w-full flex-1 object-contain object-center"
      />
      <div className="px-5 pb-[max(1.75rem,env(safe-area-inset-bottom))] pt-4">
        <button
          type="button"
          onClick={onStart}
          className="mx-auto block h-14 w-full max-w-sm rounded-2xl bg-[#C5A46D] text-base font-semibold text-[#101116]"
        >
          Начать
        </button>
      </div>
    </div>
  );
}
