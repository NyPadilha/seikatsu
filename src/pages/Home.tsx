import "react";
// import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import "../App.scss";

const Home: React.FC = () => {
	return (
		<main id="home">
			<section className="central">
				<Link to="/animelist" className="card animelist"></Link>
				<Link to="/books" className="card books"></Link>
				<Link to="/finance" className="card finance"></Link>
			</section>
		</main>
	);
};

export default Home;
