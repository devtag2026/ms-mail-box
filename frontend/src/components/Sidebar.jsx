import { Link } from "react-router-dom";

export default function Sidebar() {
  return (
    <div className="sidebar">
      <h2>OAuth Sender</h2>

      <ul>
        <li><Link to="/">Dashboard</Link></li>
        <li><Link to="/azure">Azure Setup</Link></li>
        <li><Link to="/login">OAuth Login</Link></li>
        <li><Link to="/profiles">Profiles</Link></li>
        <li><Link to="/send">Send Mail</Link></li>
        <li><Link to="/contacts">Contacts</Link></li>
      </ul>
    </div>
  );
}
