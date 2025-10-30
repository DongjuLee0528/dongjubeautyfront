import React from 'react';
import { useNavigate } from 'react-router-dom';
import styles from '../css/MainPage.module.css';

const MainPage = () => {
  const navigate = useNavigate();

  const handleStart = () => {
    navigate('/cameraPage');
  };

  return (
    <div className={styles.container}>
      <div className={styles.headerText}>
        <h1 className={styles.mainTitle}>우리 동주네 뷰티샵</h1>
        <p className={styles.description}>
          AI 얼굴 인식으로 나만의 퍼스널 컬러를 찾아보세요!
          <br />
          카메라에 얼굴을 비추면 당신에게 어울리는 컬러를 추천해드립니다.
        </p>
      </div>

      <button className={styles.startButton} onClick={handleStart}>
        START
      </button>
    </div>
  );
};

export default MainPage;
