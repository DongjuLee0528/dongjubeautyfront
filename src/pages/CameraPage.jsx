import React, { useRef, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import styles from '../css/CameraPage.module.css';
import axios from 'axios';

const CameraPage = () => {
  const navigate = useNavigate();

  const [cameraMode, setCameraMode] = useState('live');
  const [capturedImage, setCapturedImage] = useState(null);

  const [debug, setDebug] = useState(false);
  const [exifCorrection, setExifCorrection] = useState(true);
  const [acceptLanguage, setAcceptLanguage] = useState('ko');

  const [result, setResult] = useState(null);
  const [result2, setResult2] = useState(null);

  const videoRef = useRef(null);
  const canvasRef = useRef(null);

  const addLog = (message) => {
    const timestamp = new Date().toISOString();
    const logMessage = `[${timestamp}] ${message}`;
    console.log(logMessage);
  };

  useEffect(() => {
    async function setupWebcam() {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { aspectRatio: 16 / 9 },
          audio: false,
        });
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
      } catch (err) {
        console.error('카메라 세팅 실패: ', err);
        alert('웹캠 사용을 허용해주세요.');
        addLog(`에러: 카메라 세팅 실패 - ${err.message}`);
      }
    }
    setupWebcam();

    const videoElement = videoRef.current;

    return () => {
      if (videoElement?.srcObject) {
        const stream = videoElement.srcObject;
        stream.getTracks().forEach((track) => track.stop());
        videoElement.srcObject = null;
      }
    };
  }, []);

  useEffect(() => {
    if (capturedImage && cameraMode === 'captured' && canvasRef.current) {
      const canvas = canvasRef.current;
      const context = canvas.getContext('2d');
      const image = new Image();

      image.src = capturedImage;
      image.onload = () => {
        canvas.width = image.width;
        canvas.height = image.height;
        context.drawImage(image, 0, 0);
      };
    }
  }, [capturedImage, cameraMode]);

  const dataUrlToFile = (dataUrl, imageName) => {
    const arr = dataUrl.split(',');
    const mime = arr[0].match(/:(.*?);/)[1];
    const bstr = atob(arr[1]);
    let n = bstr.length;
    const u8arr = new Uint8Array(n);
    while (n--) {
      u8arr[n] = bstr.charCodeAt(n);
    }
    return new File([u8arr], imageName, { type: mime });
  };

  const ImageToBase64 = (image) => {
    console.log('🔄 Converting file to base64:', image.name);
    addLog(`Base64 변환 시작: ${image.name}`);

    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => {
        const base64String = reader.result.split(',')[1];
        console.log('Base64 conversion completed, length:', base64String.length);
        addLog(`Base64 변환 완료, 길이: ${base64String.length} characters`);
        resolve(base64String);
      };
      reader.onerror = (error) => {
        console.error('Base64 conversion failed:', error);
        addLog(`Base64 변환 실패: ${error.message}`);
        reject(error);
      };
      reader.readAsDataURL(image);
    });
  };

  const handleCapture = async () => {
    if (videoRef.current && canvasRef.current) {
      const video = videoRef.current;
      const canvas = document.createElement('canvas');
      const context = canvas.getContext('2d');

      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;

      context.translate(canvas.width, 0);
      context.scale(-1, 1);
      context.drawImage(video, 0, 0, canvas.width, canvas.height);

      const imageDataUrl = canvas.toDataURL('image/png');
      setCapturedImage(imageDataUrl);
      setCameraMode('captured');
      addLog('사진 촬영이 완료되었습니다');
    }
  };

  const handleRetake = () => {
    setCapturedImage(null);
    setCameraMode('live');

    if (videoRef.current) {
      videoRef.current.play();
    }
  };

  const handleJsonRequest = async () => {
    if (!capturedImage) {
      const errorMsg = '전송할 이미지가 없습니다.';
      console.error(errorMsg);
      addLog(`에러: ${errorMsg}`);
      alert('전송할 이미지가 없습니다.');
      return;
    }

    try {
      const imageFile = dataUrlToFile(capturedImage, 'photo.png');
      const base64Image = await ImageToBase64(imageFile);

      const requestBody = {
        image: base64Image,
        options: {
          traceId: `test-${Date.now()}`,
          exif_correction: exifCorrection,
          debug: debug,
        },
      };

      console.log('Request body prepared:', {
        ...requestBody,
        image_base64: `[BASE64 DATA - ${base64Image.length} chars]`,
      });
      addLog(`요청 바디 준비 완료, trace ID: ${requestBody.options.traceId}`);

      const base = process.env.REACT_APP_API_BASE || '';
      const headers = {
        'Content-Type': 'application/json',
        'Accept-Language': acceptLanguage,
        'X-Trace-Id': requestBody.options.traceId,
      };

      addLog(`1차 요청: /api/analyze`);
      const analyzeUrl = `${base}/api/analyze?debug=${debug}`;
      console.log('Making request to:', analyzeUrl);
      addLog(`요청 URL: ${analyzeUrl}`);

      console.log('Request headers:', headers);
      addLog(`요청 헤더: ${JSON.stringify(headers, null, 2)}`);

      const analyzeResponse = await fetch(analyzeUrl, {
        method: 'POST',
        headers: headers,
        body: JSON.stringify(requestBody),
      });

      console.log('Response received:', analyzeResponse.status, analyzeResponse.statusText);
      addLog(`응답 수신: ${analyzeResponse.status} ${analyzeResponse.statusText}`);

      const analyzeResponseData = await analyzeResponse.json();
      console.log('Response data:', analyzeResponseData);
      addLog(`응답 데이터 파싱 완료`);

      setResult(JSON.stringify(analyzeResponseData, null, 2));

      if (analyzeResponse.ok) {
        addLog(`요청 성공`);
      } else {
        addLog(`응답 상태 코드: ${analyzeResponse.status}`);
      }

      addLog(`1차 요청 성공`);

      addLog(`2차 요청: /api/face-shape`);
      const faceShapeUrl = `${base}/api/face-shape?debug=${debug}`;
      console.log('Making request to:', faceShapeUrl);
      addLog(`요청 URL: ${faceShapeUrl}`);

      console.log('Request headers:', headers);
      addLog(`요청 헤더: ${JSON.stringify(headers, null, 2)}`);

      const faceShapeResponse = await fetch(faceShapeUrl, {
        method: 'POST',
        headers: headers,
        body: JSON.stringify(requestBody),
      });

      console.log('Response received:', faceShapeResponse.status, faceShapeResponse.statusText);
      addLog(`응답 수신: ${faceShapeResponse.status} ${faceShapeResponse.statusText}`);

      const faceShapeResponseData = await faceShapeResponse.json();
      console.log('Response data:', faceShapeResponseData);
      addLog(`응답 데이터 파싱 완료`);

      setResult2(JSON.stringify(faceShapeResponseData, null, 2));

      if (faceShapeResponse.ok) {
        addLog(`요청 성공`);
      } else {
        addLog(`응답 상태 코드: ${faceShapeResponse.status}`);
      }

      addLog(`2차 요청 성공`);

      // API 응답 데이터를 직접 전달
      const combinedResult = {
        analyze: analyzeResponseData,
        faceShape: faceShapeResponseData,
        traceId: requestBody.options.traceId,
      };

      try {
        navigate('/resultPage', { state: { results: combinedResult } });
        addLog(`결과 페이지로 네비게이션 성공`);
      } catch (navError) {
        console.error('Navigation failed:', navError);
        addLog(`네비게이션 실패: ${navError.message}`);
      }
    } catch (error) {
      console.error('Request failed:', error);
      const errorMsg = `요청 실패: ${error.message}`;
      addLog(errorMsg);
    } finally {
      addLog(`요청 처리 완료`);
    }
  };

  const handleFileRequest = async () => {
    if (!capturedImage) {
      const errorMsg = '전송할 이미지가 없습니다.';
      console.error(errorMsg);
      addLog(`에러: ${errorMsg}`);
      alert('전송할 이미지가 없습니다.');
      return;
    }

    try {
      const formData = new FormData();
      // PNG -> JPG 변환
      const jpgDataUrl = capturedImage.replace(/^data:image\/png/, 'data:image/jpeg');
      const imageFile = dataUrlToFile(jpgDataUrl, 'photo.jpg');
      formData.append('file', imageFile);

      console.log('FormData prepared with file:', imageFile.name);
      addLog(`FormData 준비 완료: ${imageFile.name}`);

      const base = process.env.REACT_APP_API_BASE || '';
      const traceId = `test-${Date.now()}`;
      const headers = {
        'Accept-Language': acceptLanguage,
        'X-Trace-Id': traceId,
        'Content-Type': 'multipart/form-data',
      };

      // 1차 요청: /api/analyze/file
      const analyzeUrl = `${base}/api/analyze/file?debug=${debug}&exif_correction=${exifCorrection}`;
      addLog(`파일 업로드 1차 요청: ${analyzeUrl}`);

      let analyzeResponse;
      try {
        analyzeResponse = await axios.post(analyzeUrl, formData, { headers });
        console.log('Response data:', analyzeResponse.data);
        addLog(`응답 데이터 파싱 완료`);
        setResult(JSON.stringify(analyzeResponse.data, null, 2));
      } catch (err) {
        throw new Error(`1차 요청 실패: ${err.response?.status} ${err.response?.data || err.message}`);
      }

      addLog(`1차 요청 성공`);

      // 2차 요청: /api/face-shape/file
      const faceShapeUrl = `${base}/api/face-shape/file?debug=${debug}&exif_correction=${exifCorrection}`;
      addLog(`파일 업로드 2차 요청: ${faceShapeUrl}`);

      let faceShapeResponse;
      try {
        faceShapeResponse = await axios.post(faceShapeUrl, formData, { headers });
        console.log('Response data:', faceShapeResponse.data);
        addLog(`응답 데이터 파싱 완료`);
        setResult2(JSON.stringify(faceShapeResponse.data, null, 2));
      } catch (err) {
        throw new Error(`2차 요청 실패: ${err.response?.status} ${err.response?.data || err.message}`);
      }

      addLog(`2차 요청 성공`);

      // API 응답 데이터를 직접 전달
      const combinedResult = {
        analyze: analyzeResponse.data,
        faceShape: faceShapeResponse.data,
        traceId: traceId,
      };

      try {
        navigate('/resultPage', { state: { results: combinedResult } });
        addLog(`결과 페이지로 네비게이션 성공`);
      } catch (navError) {
        console.error('Navigation failed:', navError);
        addLog(`네비게이션 실패: ${navError.message}`);
      }
    } catch (error) {
      console.error('File upload failed:', error);
      const errorMsg = `파일 업로드 실패: ${error.message}`;
      addLog(errorMsg);
    } finally {
      addLog(`파일 업로드 처리 완료`);
    }
  };

  return (
    <>
      <div className={styles['camera-page-root']}>
        <div className={styles['camera-page-container']}>
          <header>
            <a href="CameraPage" className={styles['logo-image']}>
              <img src="/logo192.png" alt="logo" />
            </a>
            <div className={styles['design-container']}>
              소프트웨어학부
              <div className={styles['design-bar']}></div>
            </div>
          </header>
          <div className={styles['content-container']}>
            <main>
              <video
                id="webcam"
                ref={videoRef}
                autoPlay
                playsInline
                className={styles['webcam']}
                style={{ display: cameraMode === 'live' ? 'block' : 'none' }}
              ></video>
              <canvas
                id="camera"
                ref={canvasRef}
                className={styles['camera']}
                style={{ display: cameraMode === 'captured' ? 'block' : 'none' }}
              ></canvas>
              <div className={styles['button-container']}>
                {cameraMode === 'live' ? (
                  <div className={styles['button-box']}>
                    <button className={styles['capture-btn']} onClick={handleCapture}>
                      사진찍기
                    </button>
                  </div>
                ) : (
                  <>
                    <div className={styles['button-box']}>
                      <button className={styles['send-btn']} onClick={handleFileRequest}>
                        전송하기
                      </button>
                      <button className={styles['retake-btn']} onClick={handleRetake}>
                        다시찍기
                      </button>
                    </div>
                  </>
                )}
              </div>
            </main>
          </div>
        </div>
      </div>
    </>
  );
};

export default CameraPage;
