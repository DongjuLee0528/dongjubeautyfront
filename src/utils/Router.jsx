import { createBrowserRouter, Outlet } from 'react-router-dom';
import { createGlobalStyle } from 'styled-components';
import MainPage from'../pages/MainPage';
import LoadingPage from'../pages/LoadingPage';
import CameraPage from'../pages/CameraPage';
import ResultPage from'../pages/ResultPage';

const GlobalStyle = createGlobalStyle`
  * {
    margin: 0;
    padding: 0;
    box-sizing: border-box;
  }
  
  ::-webkit-scrollbar {
    width: 10px;
  }

  ::-webkit-scrollbar-track {
    background: #1f2029;
  }

  ::-webkit-scrollbar-thumb {
    background: #464858;
  }

  ::-webkit-scrollbar-thumb:hover {
    background: #777a91;
  }
`;

const router = createBrowserRouter([
  {
    path: '/',
    element: (
      <>
        <GlobalStyle />
        <Outlet />
      </>
    ),
    children: [
      {
        path: '',
        element: <MainPage />,
      },
      {
        path: '/loadingPage',
        element: <LoadingPage />,
      },
      {
        path: 'cameraPage',
        element: <CameraPage />,
      },
      {
        path: 'resultPage',
        element: <ResultPage />,
      },
    ],
  },
]);

export default router;