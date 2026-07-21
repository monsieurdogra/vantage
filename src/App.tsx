import { useState } from "react";
import Header from "./components/layout/Header";
import ExploreView from "./components/explore/ExploreView";
import PortfolioView from "./components/portfolio/PortfolioView";

export default function App() {
  const [tab, setTab] = useState<"explore" | "portfolio">("explore");

  return (
    <div className="page">
      <Header tab={tab} onTabChange={setTab} />
      {tab === "explore" ? <ExploreView /> : <PortfolioView />}
      <footer className="foot">
        <p>
          Educational tool. Rates and prices may lag the live market. Nothing here is financial
          advice, a forecast, or a buy/sell signal. It surfaces the exposure and historical risk
          you already carry so you can decide what to do about it.
        </p>
      </footer>
    </div>
  );
}
