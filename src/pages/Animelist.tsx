import type React from "react";
import { Link } from "react-router-dom";

const Animelist: React.FC = () => {
	return (
		<main id="animelist">
			<Link className="home-btn" to="/">
				Home
			</Link>
		</main>
	);
};

export default Animelist;
