import { useState } from 'react'
import{useNavigate} from 'react-router' 
import"../auth.form.scss"
import{useAuth}from"../hooks/useAuth"



const Login = () => {
    const { loading, handleLogin } = useAuth()
    const navigate = useNavigate()
    const[email,setEmail] = useState("")
    const[password,setPassword] = useState("")

    const handleSubmit = async (e) => {
        e.preventDefault()
        const data = await handleLogin({ email, password })
        if (data) {
            navigate('/')
        }
    }
    if(loading){
      return(<main><h1>Loading....</h1></main>)
    }




  return (
    <main>
   <div className="form-container">
      <h1>login</h1>

        <form onSubmit={handleSubmit}>

        <div className="input-group">
          <label htmlFor="email">Email</label>
          <input type ="email" id="email" name="email" placeholder='Enter email address' value={email} onChange={(e) => setEmail(e.target.value)}/>
        </div>

        <div className="input-group">
          <label htmlFor="password">Password</label>
          <input type="password" id="password" name="password" placeholder='Enter password' value={password} onChange={(e) => setPassword(e.target.value)}/>
        </div>

         <button className='button primary-button'>login</button>

        </form>
        <p>Don't have an account? <button className="link-button" onClick={() => navigate('/register')}>Register</button></p>
      </div>
 </main>
  )
}
export default Login