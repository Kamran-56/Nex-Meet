import { Link } from 'react-router-dom';

import "../App.css"
export default function LandingPage() {
    return (
        <div className='landingPageContainer'>
            <nav className='nav-bar'>
                <div className="nav-bar-items">
                    <div className='app-heading'>Nex-Meet</div>
                    <div className="nav-links">
                        <a href="#">Join as Guest</a>
                        <a href="#">Register</a>
                        <a href="#" className='login-btn'>Login</a>
                    </div>
                </div>
            </nav>

            <div className='body-content'>
                <section>
                <div className="body-text">
                    <div className='body-text-main'>
                        <span className="coloured-body">Connect</span> with your
                        <p>Loved Ones</p>
                    </div>
                    <p>Cover a distance by nex-meet video call</p>
                </div>
                 <Link to="/auth" className="body-btn">
    Get Started
</Link>
                </section> 

                <div className="body-images">
                    <img src="mobile.png" alt="bg image" className='hero-image' />
                </div>
            </div>

        </div>
    )
}
