# 곽래영 | 백엔드 개발 · 데이터베이스 운영

[**포트폴리오 보기**](https://gwakry.github.io/) · [실무 경험](https://gwakry.github.io/#experience) · [프로젝트](https://gwakry.github.io/#projects) · [기술 스택](https://gwakry.github.io/#skills)

Oracle DB 운영 경험과 직접 구현한 프로젝트를 소개하는 GitHub Pages 사이트입니다. 기술 스택에서 항목을 선택하면 그 기술을 사용한 사례로 이동합니다.

## 대표 프로젝트

| 프로젝트 | 시연과 구현 과정 | 개인 기여 코드 |
| --- | --- | --- |
| [VisionOfVision](https://gwakry.github.io/#visionofvision) | [음성 검색](https://gwakry.github.io/#vision-search) · [보행 안내](https://gwakry.github.io/#vision-guide) · [즐겨찾기](https://gwakry.github.io/#vision-save) | [React Native · Flask · MySQL](https://github.com/GwakRY/visionofvision-navigation) |
| [RentMate](https://gwakry.github.io/#rentmate) | [사진 등록](https://gwakry.github.io/#rent-listing) · [실시간 채팅](https://gwakry.github.io/#rent-chat) · [구매 후기](https://gwakry.github.io/#rent-review) | [React · TypeScript · Firestore](https://github.com/GwakRY/rentmate-contribution) |

프로젝트 상세 화면에서 시연 장면을 선택하면 관련 구현 설명과 코드 링크를 확인할 수 있습니다.

## 사이트 구성

- [`index.html`](./index.html)에 실무 경험, 프로젝트별 시연과 아키텍처, 기술별 이동 경로를 담았습니다.
- [`styles.css`](./styles.css)에서 화면 너비에 따른 배치와 라이트·다크 모드를 정의합니다.
- [`app.js`](./app.js)에서 주소에 따른 화면 전환, 뒤로 가기 시 초점 복원, 시연 재생과 일시정지를 처리합니다.

## 로컬에서 보기

별도 빌드 과정이 없는 정적 사이트입니다. Python 3이 설치된 환경에서 저장소 최상위 폴더로 이동해 실행합니다.

```bash
python3 -m http.server 8000 --bind 127.0.0.1
```

브라우저에서 [http://127.0.0.1:8000](http://127.0.0.1:8000)을 엽니다. 시연 파일은 자바스크립트로 불러오므로 로컬 서버를 통해 확인합니다.
