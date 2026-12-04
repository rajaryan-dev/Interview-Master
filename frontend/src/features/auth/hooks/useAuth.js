import {useContext,useEffect,useCallback}from"react";
import{AuthContext}from"../auth.context";
import{login,register,logout,getMe}from"../services/auth.api";


export const useAuth = ()=>{
    const context = useContext(AuthContext)
    const{user,setUser,loading,setLoading} = context

    const handleLogin = useCallback(async ({email,password})=>{
        setLoading(true)
        try{
            const data = await login(email,password)
            setUser(data.user)
            return data
        }catch(error){
            console.error(error)
            return null
         } finally {
                setLoading(false)
        }
    }, [setLoading, setUser])

    const handleRegister = useCallback(async({username,email,password})=>{
        setLoading(true)
        try{
            const data = await register(username,email,password)
            setUser(data.user)
            return data
        } catch (error) {
            console.error(error)
            return null
        } finally {
            setLoading(false)
        }
    }, [setLoading, setUser])

    const handleLogout = useCallback(async()=>{
        setLoading(true)
        try{
            await logout()
            setUser(null)
        }catch(error) {
            console.error(error)
        }finally{   
            setLoading(false)
        }
    }, [setLoading, setUser])

     useEffect(()=>{
            const getAndsetUser = async()=>{
                try{
                    const data = await getMe()
                    setUser(data.user)
                 } catch{
                    setUser(null)
                 } finally{
                    setLoading(false)
                 }
                
            }
            getAndsetUser()
        },[setLoading, setUser])

    return { user, loading, handleLogin, handleRegister, handleLogout };
}