import type React from "react";
import { Link } from "react-router-dom";

const Investments: React.FC = () => {
	return (
		<main>
			<section className="nav">
				<Link to="/monthly-cash-flow" className="btn">
					Monthly Cash Flow
				</Link>
				<Link to="/assets" className="btn">
					Assets
				</Link>
				<Link to="/fixed-income" className="btn">
					Fixed Income
				</Link>
				<Link to="/earnings" className="btn">
					Earnings
				</Link>
				<Link to="/crypto" className="btn">
					Crypto
				</Link>
			</section>
		</main>
	);
};

export default Investments;
