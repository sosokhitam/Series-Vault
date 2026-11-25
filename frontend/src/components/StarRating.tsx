import { StarIcon } from './Icons';

type Props = {
  score: number | null;
};

export function StarRating({ score }: Props) {
  const value = typeof score === 'number' ? Math.round(score) : 0;

  return (
    <span
      className="star-display"
      aria-label={value > 0 ? `${value} dari 5 bintang` : 'Belum ada rating'}
    >
      {[1, 2, 3, 4, 5].map((item) => (
        <StarIcon
          key={item}
          className={item <= value ? 'star-filled' : 'star-empty'}
        />
      ))}
    </span>
  );
}
