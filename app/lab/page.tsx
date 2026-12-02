import KinStar from '@/components/KinStar';
import InfoTip from '@/components/InfoTip';

export const metadata = { title: 'K.I.N. visual lab' };

export default function Lab() {
  return (
    <div className="shell single">
      <main className="content lab">
        <p className="eyebrow">K.I.N. visual lab</p>
        <h1>
          Birth of a star <InfoTip id="kinVisual" />
        </h1>
        <p className="lede">
          Test every stage by hand. Turn on the simulated voice (or your live mic) and switch to Listening or AI Speaking to
          see the visual react to sound.
        </p>
        <div className="lab-stage">
          <KinStar controls />
        </div>
      </main>
    </div>
  );
}
