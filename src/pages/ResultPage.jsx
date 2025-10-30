import React, { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import styles from '../css/ResultPage.module.css';

const ResultPage = () => {
  const location = useLocation();
  const navigate = useNavigate();

  // CameraPage에서 전달받은 results
  const initialResults = location.state?.results || null;
  const traceId = location.state?.traceId;

  const [outputOfFaceShape, setOutputOfFaceShape] = useState('결과 없음');
  const [outputOfPersonalColor, setOutputOfPersonalColor] = useState('결과 없음');
  const [palette, setPalette] = useState(['#FF0000', '#00FF00', '#0000FF']);

  useEffect(() => {
    if (initialResults) {
      // 1️⃣ CameraPage에서 받은 결과가 있으면 바로 화면 표시
      setOutputOfFaceShape(initialResults.faceShape?.face_shape_ko || initialResults.faceShape?.shape || '결과 없음');
      setOutputOfPersonalColor(
        initialResults.analyze?.season_ko ||
          initialResults.analyze?.season + ' ' + initialResults.analyze?.tone ||
          '결과 없음'
      );
      setPalette(initialResults.analyze?.palette || ['#fff']);
      return;
    }

    // 2️⃣ fallback: 서버 GET 호출 (optional)
    if (!traceId) {
      alert('결과 조회에 필요한 traceId가 없습니다.');
      navigate('/');
      return;
    }

    const fetchResultsFromServer = async () => {
      try {
        const base = process.env.REACT_APP_API_BASE || '';
        const url = `${base}/api/result?traceId=${traceId}`;
        const response = await fetch(url, { headers: { 'Accept-Language': 'ko' } });
        if (!response.ok) throw new Error(`서버 응답 실패: ${response.status}`);
        const data = await response.json();

        setOutputOfFaceShape(data.faceShape?.face_shape_ko || data.faceShape?.shape || '결과 없음');
        setOutputOfPersonalColor(
          data.analyze?.season_ko || data.analyze?.season + ' ' + data.analyze?.tone || '결과 없음'
        );
        setPalette(data.analyze?.palette || ['#fff']);
      } catch (error) {
        alert('결과 데이터를 불러올 수 없습니다. 다시 시도해주세요.');
        navigate('/');
      }
    };

    fetchResultsFromServer();
  }, [initialResults, traceId, navigate]);

  return (
    <div className={styles['result-page-root']}>
      <div className={styles['result-page-container']}>
        <header>
          <a href="/" className={styles['logo-image']}>
            <img src="/logo192.png" alt="logo" />
          </a>
          <div className={styles['design-container']}>
            소프트웨어학부
            <div className={styles['design-bar']}></div>
          </div>
        </header>
        <div className={styles['content-container']}>
          <main>
            <article className={styles['result-output-container']}>
              <section className={styles['output-section']}>
                <p className={styles['output-title']}>얼굴형 결과</p>
                <pre className={styles['output']}>{outputOfFaceShape}</pre>
              </section>
              <section className={styles['output-section']}>
                <p className={styles['output-title']}>퍼스널 컬러 결과</p>
                <pre className={`${styles['output']} ${styles['outputOfPersonal']}`}>{outputOfPersonalColor}</pre>
                <div className={styles['pal-container']}>
                  {palette.map((pal, index) => (
                    <div key={index} className={styles['pal-box']}>
                      <div className={styles['pal-color']} style={{ '--color': pal }}></div>
                      <pre className={styles['output']}>{pal}</pre>
                    </div>
                  ))}
                </div>
              </section>
            </article>
            <button className={styles['restart-button']} onClick={() => navigate('/')}>
              처음으로
            </button>
          </main>
        </div>
      </div>
    </div>
  );
};

export default ResultPage;
