import rubleIcon from '../assets/icons/pmr-ruble.png';

export function PmrRubleIcon() {
  return (
    <span
      role="img"
      aria-label="руб. ПМР"
      style={{
        display: 'inline-block',
        width: '1em',
        height: '1em',
        verticalAlign: '-0.15em',
        marginLeft: 3,
        backgroundColor: 'currentColor',
        maskImage: `url(${rubleIcon})`,
        WebkitMaskImage: `url(${rubleIcon})`,
        maskSize: 'contain',
        WebkitMaskSize: 'contain',
        maskRepeat: 'no-repeat',
        WebkitMaskRepeat: 'no-repeat',
        maskPosition: 'center',
        WebkitMaskPosition: 'center',
      }}
    />
  );
}
