import type React from "react";
import { Link } from "react-router-dom";

const Finance: React.FC = () => {
	return (
		<main id="finance">
			<section className="nav">
				<Link to="/finance/daily" className="btn">
					Daily
				</Link>
				<Link to="/finance/accounts" className="btn">
					Accounts
				</Link>
				<Link to="/finance/categories" className="btn">
					Categories
				</Link>
			</section>
		</main>
	);
};

export default Finance;
