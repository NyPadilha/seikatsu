import "react";
import { Link } from "react-router-dom";
import "../App.scss";

const Home: React.FC = () => {
	return (
		<main id="home">
			<div className="time-progress">
				<iframe
					title="time-progress-bar"
					src="https://indify.co/widgets/live/progressBar/OGDIEMrNCVgIdbGcwx3B"
					className="progress-bar"
				/>
			</div>
			<section className="central">
				<Link to="/animelist" className="card animelist"></Link>
				<Link to="/books" className="card books"></Link>
				<Link to="/finance" className="card finance"></Link>
				<Link to="/goals" className="card goals">
					Goals
				</Link>
				<Link to="/training" className="card training">
					Trainings
				</Link>
				<Link to="/travels" className="card travels">
					Travels
				</Link>
			</section>
		</main>
	);
};

export default Home;
