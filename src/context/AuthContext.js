// ** React Imports
import { createContext, useEffect, useState } from 'react'

// ** Next Import
import { useRouter } from 'next/router'

// ** Axios
import axios from 'axios'

// ** Config
import authConfig from 'src/configs/auth'

// ** Web Socket Imports
import SockJS from 'sockjs-client'
import Stomp from 'stompjs'

// ** Defaults
const defaultProvider = {
  user: null,
  loading: true,
  setUser: () => null,
  setLoading: () => Boolean,
  login: () => Promise.resolve(),
  logout: () => Promise.resolve()
}
const AuthContext = createContext(defaultProvider)

const AuthProvider = ({ children }) => {
  // ** States
  const [user, setUser] = useState(defaultProvider.user)
  const [loading, setLoading] = useState(defaultProvider.loading)

  // ** Hooks
  const router = useRouter()
  
  const [loginLoading, setLoginLoading] = useState(false)

    useEffect(() => {
      const initAuth = async () => {
        const storedToken = window.localStorage.getItem(authConfig.storageTokenKeyName)
        if (storedToken) {
          setLoading(true)
          await axios
            .get(authConfig.meEndpoint, {
              headers: {
                Authorization: storedToken
              }
            })
            .then(async response => {
              setLoading(false)
              setUser({ ...response.data.userData })
            })
            .catch(() => {
              localStorage.removeItem('userData')
              localStorage.removeItem('refreshToken')
              localStorage.removeItem('accessToken')
              setUser(null)
              setLoading(false)
              if (authConfig.onTokenExpiration === 'logout' && !router.pathname.includes('login')) {
                router.replace('/login')
              }
            })
        } else {
          setLoading(false)
        }
      }
      initAuth()
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [])

  const handleLogin = (params, errorCallback) => {
    axios
      .post(authConfig.loginEndpoint, params)
      .then(async response => {
        params.rememberMe
          ? window.localStorage.setItem(authConfig.storageTokenKeyName, response.data.accessToken)
          : null
        const returnUrl = router.query.returnUrl
        setUser({ ...response.data.userData })
        params.rememberMe ? window.localStorage.setItem('userData', JSON.stringify(response.data.userData)) : null
        const redirectURL = returnUrl && returnUrl !== '/' ? returnUrl : '/'
        router.replace(redirectURL)
      })
      .catch(err => {
        if (errorCallback) errorCallback(err)
      })
  }

  const handleLogout = () => {
    setUser(null)
    window.localStorage.removeItem('userData')
    window.localStorage.removeItem(authConfig.storageTokenKeyName)
    router.push('/login')
  }

  // ** Socket

  const [connection, setConnection] = useState(false)
  const [status, setStatus] = useState("")


  const websocket = async () => {
    const socket = new SockJS(`${'https://83d6-85-73-238-167.ngrok.io/websocket'}`)
    const stompClient = Stomp.over(socket)

    const beforeConnect = () => {
      // Code to run before the connection is established
      setStatus('Connecting')
      console.log('Before connect')
    }

    const onConnect = () => {
      console.log('Connected')
      stompClient.subscribe('/user/queue/ui', onMessageReceived)
      setConnection(true)
      setStatus("Connection is Established")
    }

    const onClose = () => {
      // Code to handle when the WebSocket connection is closed
      console.log('WebSocket connection closed')
      setConnection(false)
      setStatus('Connection is Closed')
    }

    const onMessageReceived = message => {
      // Code to handle received messages
      console.log('Received message:', JSON.parse(message.body))
    }

    stompClient.connect(
      {
        Authorization: `Bearer eyJhbGciOiJIUzUxMiJ9.eyJzdWIiOiJhZG1pbkBtbXAuY29tIiwiYXV0aCI6IlJPTEVfQUdFTlRfQURNSU4iLCJleHAiOjE2ODY1NjMzNjJ9.mxjYi-QXS0vmy5WbxDhWGuMezqiSOt0arZ0fU_51dPbGfglqqhGMCfXfHpaGXW8Qr3GmuMOd6dHWvUcli0Ke-Q ` // Assuming _jwtToken is defined
      },
      onConnect,
      beforeConnect
    )

    // Assign the onClose handler to the WebSocket object's onclose event
    socket.onclose = onClose

    return () => {
      // Cleanup function to disconnect the socket when the component is unmounted
      stompClient.disconnect()
      setConnection(false)
    }
  }



  useEffect(() => {
    if (user != null) {
      websocket()
    }
  }, [user && loginLoading == false])

  
  const values = {
    user,
    loading,
    connection,
    status,
    setUser,
    setLoading,
    setLoginLoading,
    login: handleLogin,
    logout: handleLogout
  }

  return <AuthContext.Provider value={values}>{children}</AuthContext.Provider>
}

export { AuthContext, AuthProvider }
