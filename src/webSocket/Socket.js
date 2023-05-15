import SockJS from 'sockjs-client'
import Stomp from 'stompjs'
import { useEffect, useState, useContext } from 'react'
// ** Next Import
import { useRouter } from 'next/router'

import { AuthContext } from 'src/context/AuthContext'

const Socket = () => {
  const { loading, connection, user, status } = useContext(AuthContext)

  const router = useRouter()
  const currentUrl = router.asPath
  const { setLoginLoading } = useContext(AuthContext)

  useEffect(() => {
    if (currentUrl === '/login/') {
      setLoginLoading(true)
    } else {
      setLoginLoading(false)
    }
  }, [])

  return (
    <>
      {(!connection && user) || loading ? (
        <>
          <div className='overlay'>
            <div className='center'>
              <div className='spinner'>
                <div></div>
                <div></div>
                <div></div>
                <div></div>
                <div></div>
                <div></div>
              </div>
            </div>
            <div className='centerPara'>
              <h1>{status}</h1>
            </div>
          </div>
        </>
      ) : null}
    </>
  )
}

export default Socket
