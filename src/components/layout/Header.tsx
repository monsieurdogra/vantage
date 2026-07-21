interface Props {
  tab: "explore" | "portfolio";
  onTabChange: (t: "explore" | "portfolio") => void;
}

export default function Header({ tab, onTabChange }: Props) {
  return (
    <header className="masthead">
      <div className="eyebrow">Vantage</div>
      <h1>See your exposure, not a forecast.</h1>
      <p className="lede">
        Explore the historical behavior of FX, stocks, bonds, and crypto, with honest
        scenario and risk numbers, never a predicted price. Hold a portfolio across asset
        classes and see your aggregate risk and how your positions move together.
      </p>
      <nav className="tabs">
        <button className={tab === "explore" ? "tab active" : "tab"} onClick={() => onTabChange("explore")}>Explore</button>
        <button className={tab === "portfolio" ? "tab active" : "tab"} onClick={() => onTabChange("portfolio")}>Portfolio</button>
      </nav>
    </header>
  );
}
