import "react";
// import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import "../App.scss";

const Home: React.FC = () => {
	return (
		<main id="home">
			<Link to="/animelist" className="card animelist"></Link>
		</main>
	);
};

export default Home;
