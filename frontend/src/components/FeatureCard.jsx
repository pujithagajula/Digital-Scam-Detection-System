import { Link } from "react-router-dom";
import Icon from "./Icons.jsx";

export default function FeatureCard({ icon, title, description, to, tone = "cyan", action = "Check now" }) {
  return (
    <Link className="feature-card" to={to}>
      <div className={`feature-icon feature-${tone}`}><Icon name={icon} size={21} /></div>
      <div className="feature-copy"><h3>{title}</h3><p>{description}</p></div>
      <div className="feature-action">{action}<Icon name="chevron" size={17} /></div>
    </Link>
  );
}
